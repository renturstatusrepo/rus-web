"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { callApi, errorMessage, getAccount, getToken } from "@/lib/account";
import {
  IMAGE_TYPES,
  MAX_IMAGE_BYTES,
  MAX_VIDEO_BYTES,
  MIN_BUDGET,
  MIN_REWARD,
  VIDEO_TYPES,
  type Format,
} from "@/lib/campaign-fields";
import { getMyCampaign, uploadMedia } from "@/lib/campaigns";
import { getMyBusiness, registerBusinessPath } from "@/lib/seller";

const text = (value: FormDataEntryValue | null) => (typeof value === "string" ? value.trim() : "");
const amount = (value: FormDataEntryValue | null) => {
  const n = Number(text(value).replace(/,/g, ""));
  return Number.isFinite(n) && n >= 0 ? n : NaN;
};
const file = (formData: FormData, name: string) => {
  const f = formData.get(name);
  return f instanceof File && f.size > 0 ? f : null;
};

async function requireSession(next: string) {
  const token = await getToken();
  const account = token ? await getAccount() : null;
  if (!token || !account) redirect(`/marketplace/login?next=${encodeURIComponent(next)}`);
  return { token, account };
}

export type CampaignFormState = { error?: string } | null;

/**
 * The fields a campaign shares between creating and editing.
 *
 * Budget and reward are only read for a paid campaign: a free one pays nobody, and asking the API to
 * meter a budget it will never spend only invites the minimums to reject it.
 */
function readShared(formData: FormData): { values: Record<string, unknown>; error?: string } {
  const title = text(formData.get("title"));
  const description = text(formData.get("description"));
  const category = text(formData.get("category"));
  const option = text(formData.get("option")) as Format;
  const type = text(formData.get("type")) === "sponsored" ? "sponsored" : "free";
  const locations = formData.getAll("locations").map((l) => text(l)).filter(Boolean);

  if (title.length < 3) return { values: {}, error: "Give the campaign a title of at least 3 characters." };
  if (description.length < 3) return { values: {}, error: "Say something about the campaign." };
  if (!category) return { values: {}, error: "Choose a category." };
  if (locations.length === 0) return { values: {}, error: "Choose at least one location." };

  const values: Record<string, unknown> = {
    title,
    description,
    category,
    option,
    type,
    location: locations,
  };

  if (type === "sponsored") {
    const budget = amount(formData.get("budget"));
    const reward = amount(formData.get("reward"));
    const sharedReward = amount(formData.get("sharedReward"));
    const min = MIN_REWARD[option] ?? 15;

    if (!Number.isFinite(budget) || budget < MIN_BUDGET) {
      return { values: {}, error: `The minimum budget is ₦${MIN_BUDGET.toLocaleString("en-NG")}.` };
    }
    if (!Number.isFinite(reward) || reward < min) {
      return { values: {}, error: `The minimum reward for a ${option} campaign is ₦${min} per view.` };
    }
    if (!Number.isFinite(sharedReward)) {
      return { values: {}, error: "Enter a reward for shared views, or 0 for none." };
    }

    values.budget = budget;
    values.reward = reward;
    values.sharedReward = sharedReward;
  } else {
    values.budget = 0;
    values.reward = 0;
    values.sharedReward = 0;
  }

  return { values };
}

/**
 * The media a campaign shows, as a stored filename — or, for a link campaign, the destination itself.
 *
 * Returns undefined when nothing was supplied, which an edit reads as "leave what is there".
 */
async function readContent(
  formData: FormData,
  option: Format,
  token: string,
): Promise<{ content?: string; error?: string }> {
  if (option === "link") {
    const url = text(formData.get("link"));
    if (!/^https?:\/\/\S+$/i.test(url)) return { error: "Enter the full link, starting with http:// or https://" };
    return { content: url };
  }

  const media = file(formData, "media");
  if (!media) return {};

  const isVideo = option === "video";
  const allowed = isVideo ? VIDEO_TYPES : IMAGE_TYPES;
  const limit = isVideo ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES;

  if (!allowed.includes(media.type)) {
    return { error: isVideo ? "Upload an MP4, MOV or WEBM video." : "Upload a JPG, PNG, WEBP or GIF image." };
  }
  if (media.size > limit) {
    return { error: `That file is larger than ${Math.round(limit / 1024 / 1024)} MB.` };
  }

  const name = await uploadMedia(token, media, isVideo ? "video" : "image");
  if (!name) return { error: "We couldn’t upload that file. Please try again." };
  return { content: name };
}

// ── Create ────────────────────────────────────────────────────────────────────

export async function createCampaign(_prev: CampaignFormState, formData: FormData): Promise<CampaignFormState> {
  const { token, account } = await requireSession("/campaigns/new");
  if (!(await getMyBusiness())) redirect(registerBusinessPath("/campaigns/new"));

  const { values, error } = readShared(formData);
  if (error) return { error };

  const option = values.option as Format;
  const { content, error: contentError } = await readContent(formData, option, token);
  if (contentError) return { error: contentError };
  if (!content) return { error: option === "link" ? "Enter a link." : "Choose a picture or video for the campaign." };

  const res = await callApi("/campaign/create", {
    method: "POST",
    token,
    body: {
      ...values,
      content,
      status: "ongoing",
      // The advertiser is the caller either way; the API bills whoever is signed in
      advertiserId: account.id,
      userId: account.id,
      withIcon: false,
      pushNotification: false,
    },
  });

  if (!res.ok) return { error: errorMessage(res, "We couldn’t start that campaign. Please try again.") };

  revalidatePath("/campaigns");
  redirect(`/campaigns/${encodeURIComponent(res.body?.data?.id ?? "")}`);
}

// ── Edit ──────────────────────────────────────────────────────────────────────

export async function updateCampaign(_prev: CampaignFormState, formData: FormData): Promise<CampaignFormState> {
  const id = text(formData.get("id"));
  if (!id) return { error: "That campaign could not be found." };

  const { token, account } = await requireSession(`/campaigns/${id}/edit`);
  const existing = await getMyCampaign(id, account.id);
  if (!existing || existing.questions) return { error: "That campaign could not be found." };

  const { values, error } = readShared(formData);
  if (error) return { error };

  const option = values.option as Format;
  const { content, error: contentError } = await readContent(formData, option, token);
  if (contentError) return { error: contentError };

  /**
   * A budget change is left out entirely. Raising one is not charged anywhere, so sending it would
   * let an advertiser grow a campaign they never paid for; the field is shown read-only for the
   * same reason.
   */
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- destructured only to drop it
  const { budget, ...editable } = values;

  const res = await callApi("/campaign/update", {
    method: "POST",
    token,
    body: {
      id,
      ...editable,
      // Keep what is already there when no new file was chosen
      ...(content ? { content } : {}),
    },
  });

  if (!res.ok) return { error: errorMessage(res, "We couldn’t save that campaign. Please try again.") };

  revalidatePath("/campaigns");
  revalidatePath(`/campaigns/${id}`);
  redirect(`/campaigns/${encodeURIComponent(id)}`);
}

// ── Pause and resume ──────────────────────────────────────────────────────────

/** "inactive" is what the API calls paused. The API decides whether a campaign may be resumed. */
export async function setCampaignPaused(_prev: CampaignFormState, formData: FormData): Promise<CampaignFormState> {
  const id = text(formData.get("id"));
  if (!id) return { error: "That campaign could not be found." };

  const paused = text(formData.get("paused")) === "1";

  const { token, account } = await requireSession("/campaigns");
  const existing = await getMyCampaign(id, account.id);
  if (!existing) return { error: "That campaign could not be found." };

  const res = await callApi("/campaign/update", {
    method: "POST",
    token,
    body: { id, status: paused ? "inactive" : "ongoing" },
  });

  if (!res.ok) return { error: errorMessage(res, `We couldn’t ${paused ? "pause" : "resume"} that campaign. Please try again.`) };

  revalidatePath("/campaigns");
  revalidatePath(`/campaigns/${id}`);
  return null;
}
