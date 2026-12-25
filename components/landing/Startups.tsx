import { formatPrice } from "@/lib/format";
import { MIN_REWARD } from "@/lib/campaign-fields";
import { DISPLAY, Heading, Photo, SECTION, StatusRing, WRAP, YELLOW } from "./ui";

export default function Startups({ photo }: { photo?: string | null }) {
  const steps = [
    {
      card: "bg-[#F6C445] text-[#10132B]",
      title: "You post an advert",
      body: "A link, a photo or a short video. Pick the states you want to reach.",
      art: (
        <div data-motion="post" className="h-[190px] w-[150px] overflow-hidden rounded-[18px] border-[6px] border-[#0D1030] bg-white">
          <div className="relative h-[130px]">
            <Photo src={photo} sizes="150px" />
          </div>
          <div data-part className="m-3 h-2.5 rounded-full bg-[#33469A]" />
          <div data-part className="mr-10 ml-3 h-2.5 rounded-full bg-[#C9CEE0]" />
        </div>
      ),
    },
    {
      card: "bg-[#A9E2F8] text-[#10132B]",
      title: "People get paid to watch",
      body: "Your budget pays them, so your first viewers show up without a following.",
      art: (
        <div data-motion="payments" className="flex w-[210px] flex-col gap-2.5">
          {["bg-white", "ml-6 bg-[#0D1030] text-white", "ml-12 bg-white"].map((look) => (
            <div key={look} data-part className={`rounded-2xl px-4 py-3 text-[17px] leading-6 font-bold whitespace-nowrap ${look}`}>
              Watched, +{formatPrice(MIN_REWARD.video)}
            </div>
          ))}
        </div>
      ),
    },
    {
      card: "bg-[#A8176A] text-white",
      title: "They post it on their status",
      body: "WhatsApp, Instagram, groups. They earn each time someone watches through their link.",
      art: (
        <div data-motion="statuses" className="relative h-[190px] w-[240px]">
          <StatusRing size={130} posts={4} color={YELLOW} style={{ left: 0, top: 24 }}>
            <Photo src={photo} sizes="130px" />
          </StatusRing>
          <StatusRing size={84} posts={2} color="#fff" style={{ left: 142, top: 0 }}>
            <Photo src={photo} sizes="84px" />
          </StatusRing>
          <StatusRing size={70} posts={1} color="#fff" style={{ left: 150, top: 108 }}>
            <Photo src={photo} sizes="70px" />
          </StatusRing>
        </div>
      ),
    },
    {
      card: "bg-[#33469A] text-white",
      title: "You see what worked",
      body: "Views, clicks and shares for every campaign, and what is left to spend.",
      art: (
        <div data-motion="chart" className="flex h-[180px] items-end gap-2.5">
          {[38, 56, 82, 104, 140, 176].map((h, i) => (
            <div key={h} data-part style={{ height: h }} className={`w-[30px] rounded-t-lg ${i === 5 ? "bg-[#F6C445]" : "bg-white"}`} />
          ))}
        </div>
      ),
    },
  ];

  return (
    <section id="startups" className="scroll-mt-4 bg-white">
      <div className={`${WRAP} ${SECTION} flex flex-col gap-7 lg:gap-12`}>
        <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr] lg:items-end lg:gap-16">
          <Heading>One view can turn into a group chat.</Heading>
          <p className="text-lg leading-7 text-pretty text-[#5A6080]">
            Nobody can promise you’ll go viral. RUS gives you a first crowd of real people, and pays them to pass you on.
          </p>
        </div>
        <ol className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {steps.map((s) => (
            <li key={s.title} className={`flex flex-col gap-7 overflow-hidden rounded-3xl px-6 py-7 ${s.card}`}>
              <div aria-hidden="true" className="flex h-[196px] items-center justify-center">
                {s.art}
              </div>
              <div>
                <h3 className={`${DISPLAY} text-[26px] leading-[30px]`}>{s.title}</h3>
                <p className="mt-2.5 leading-6">{s.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
