import { formatPrice } from "@/lib/format";
import { MIN_BUDGET, MIN_REWARD, REWARD_SHARE } from "@/lib/campaign-fields";
import CompareSwitcher from "./CompareSwitcher";
import { APP_STORE_URL, PLAY_STORE_URL } from "./links";
import { Cta, Heading, SECTION, WRAP } from "./ui";

// What one link visit costs an advertiser all in: the ₦10 reward plus RUS's share of the budget
const VISIT = Math.round(MIN_REWARD.link / REWARD_SHARE);
const EXAMPLE = 20_000;
// The least one person is paid for answering a business's questions (the API's FEEDBACK.minReward)
const MIN_ANSWER_REWARD = 50;
const APP_LINK = "font-semibold text-[#33469A] underline underline-offset-4";
const visitsFor = (budget: number) => Math.floor((budget * REWARD_SHARE) / MIN_REWARD.link).toLocaleString("en-NG");

/**
 * What the other options cost, from published Nigerian price guides read on 24 December 2026:
 * clicks ₦30 to ₦300 and ₦2,000 to ₦2,500 a day (grey.co, xpiriatech.com; ttrafikads.com and sonibaze.ng go
 * up to ₦500 a click), posts ₦20,000 to ₦400,000 for 1,000 to 10,000 followers (profolio.ng). They are
 * guides, not rate cards, so check them again whenever this page is revised.
 */
const CLICK = { low: 30, high: 300 };

export const OPTIONS = ["Advertising agency", "Social media ads", "Influencer post"];
export type CompareRow = { label: string; rus: string; others: string[] };

const rows: CompareRow[] = [
  { label: "Cost of one visit", rus: `About ${formatPrice(VISIT)}`, others: ["Set by your quote", `About ${formatPrice(CLICK.low)} to ${formatPrice(CLICK.high)}`, "No fixed cost"] },
  { label: `What ${formatPrice(EXAMPLE)} gets`, rus: `${visitsFor(EXAMPLE)} visits`, others: ["Goes to the fee first", "About 65 to 665 clicks", "One post, from a small account"] },
  { label: "Passed on by viewers", rus: "Yes. Sharers earn for each view they bring", others: ["No reward for sharing", "No reward for sharing", "No reward for sharing"] },
  { label: "Who your money reaches", rus: "70% to people who watch and share", others: ["The agency, then the media it books", "The platform", "The influencer"] },
  { label: "Smallest start", rus: `${formatPrice(MIN_BUDGET)}, once`, others: ["A monthly or project fee", "About ₦2,000 a day", "About ₦20,000 a post"] },
  { label: "Your own store included", rus: "Yes, with payments and delivery", others: ["No", "No", "No"] },
];

export default function Compare() {
  return (
    <section id="compare" className="bg-[#F4F5FA]">
      <div className={`${WRAP} ${SECTION} flex flex-col gap-7 lg:gap-12`}>
        <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-[72px]">
          <div>
            <Heading>More people, for less than an agency or an ad account.</Heading>
            <p className="mt-4 text-lg leading-7 text-pretty text-[#5A6080]">
              A visit costs less on RUS than the cheapest click in the Nigerian price guides we checked. Then the people you paid
              pass you on.
            </p>
          </div>
          <div data-motion="bars" className="flex flex-col gap-5">
            <h3 className="text-lg leading-[26px] font-semibold text-[#5A6080]">Cost of one visit to your link</h3>
            <div>
              <div className="flex items-baseline justify-between gap-4">
                <span className="text-lg font-semibold">RUS</span>
                <span className="text-[34px] leading-10 font-bold tracking-tight">{formatPrice(VISIT)}</span>
              </div>
              <div className="mt-2 h-9 rounded-lg bg-[#E4E7F3]">
                <div data-part className="h-full rounded-lg bg-[#B81B74]" style={{ width: `${(VISIT / CLICK.high) * 100}%` }} />
              </div>
            </div>
            <div>
              <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                <span className="text-lg font-semibold">Social media ads</span>
                <span className="text-2xl leading-8 font-bold tracking-tight">
                  {formatPrice(CLICK.low)} to {formatPrice(CLICK.high)}
                </span>
              </div>
              <div className="mt-2 h-6 rounded-lg bg-[#E4E7F3]">
                <div data-part className="h-full rounded-lg bg-[#8D95B8]" style={{ marginLeft: `${(CLICK.low / CLICK.high) * 100}%` }} />
              </div>
            </div>
          </div>
        </div>

        <div className="hidden overflow-hidden rounded-[20px] border border-[#DFE2EE] bg-white lg:block">
          <table className="w-full table-fixed text-left">
            <caption className="sr-only">RUS compared with other ways to advertise</caption>
            <thead>
              <tr>
                <td className="w-[17%]" />
                <th scope="col" className="w-[25%] bg-[#33469A] p-5 text-[22px] text-white">
                  RUS
                </th>
                {OPTIONS.map((o) => (
                  <th key={o} scope="col" className="p-5 font-bold">
                    {o}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.label} className="border-t border-[#DFE2EE] align-top leading-[25px]">
                  <th scope="row" className="p-5 font-semibold">
                    {r.label}
                  </th>
                  <td className="border-t border-[#5264B4] bg-[#33469A] p-5 text-lg leading-[25px] font-bold text-white">{r.rus}</td>
                  {r.others.map((v, i) => (
                    <td key={OPTIONS[i]} className="p-5 text-[#3E4460]">
                      {v}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <CompareSwitcher options={OPTIONS} rows={rows} />

        <p className="max-w-[78ch] text-sm leading-[22px] text-[#5A6080]">
          RUS: {formatPrice(10_000)} pays for {visitsFor(10_000)} link visits at the {formatPrice(MIN_REWARD.link)} reward, with no
          sharing reward added. RUS visitors are paid to visit. Social media: click prices in Nigerian ad guides, 2026; some list
          up to ₦500. Influencers: Profolio’s 2026 guide for accounts with 1,000 to 10,000 followers, ₦20,000 to ₦400,000 a post.
        </p>
        <div>
          <Cta href="/campaigns/new">Launch a campaign</Cta>
        </div>
        <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2 pt-2">
          <strong className="text-[19px] leading-7">Ask real people three questions</strong>
          <span className="max-w-[78ch] basis-full text-[17px] leading-[26px] text-[#5A6080]">
            Find out what they think of your idea before you build more of it. You pay for each answer, and people earn
            from {formatPrice(MIN_ANSWER_REWARD)} for giving one. Start it in the RUS app, on{" "}
            <a href={PLAY_STORE_URL} target="_blank" rel="noopener noreferrer" className={APP_LINK}>Google Play</a> or the{" "}
            <a href={APP_STORE_URL} target="_blank" rel="noopener noreferrer" className={APP_LINK}>App Store</a>.
          </span>
        </div>
      </div>
    </section>
  );
}
