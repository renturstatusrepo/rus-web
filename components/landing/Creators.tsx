import { PLAY_STORE_URL } from "./links";
import { Cta, Heading, Photo, SECTION, WRAP, YELLOW } from "./ui";

const points = [
  { title: "Write a brief", body: "Say what you want people to know. Creators send you their adverts." },
  { title: "Approve the ones you like", body: "Ask for changes as often as you need. Keep approval on, and only the ones you pass will run." },
  { title: "Pay when it gets watched", body: "No fee up front. You set the creator’s share of each view, from 5% to 20%." },
];

const frames = ["mt-10 -rotate-[5deg]", "rotate-2", "mt-14 rotate-6"];

export default function Creators({ photos }: { photos: (string | null)[] }) {
  return (
    <section id="creators" className="overflow-hidden bg-[#F6C445]">
      <div className={`${WRAP} ${SECTION} grid items-center gap-12 lg:grid-cols-2 lg:gap-[72px]`}>
        <div className="flex min-w-0 flex-col gap-6">
          <Heading>No video? Let creators make your adverts.</Heading>
          <ul className="flex flex-col gap-4">
            {points.map((p) => (
              <li key={p.title}>
                <h3 className="text-lg leading-[26px] font-bold">{p.title}</h3>
                <p className="leading-6">{p.body}</p>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            {/* Briefs and monthly plans live in the phone app; there is no web page for them yet */}
            <Cta href={PLAY_STORE_URL}>Write a brief in the app</Cta>
            <span className="leading-6">Comes with a monthly plan.</span>
          </div>
        </div>
        <div aria-hidden="true" data-motion="deal" className="flex min-w-0 justify-center gap-4">
          {frames.map((tilt, i) => (
            <div key={tilt} data-part className={`relative aspect-[9/16] max-w-[190px] min-w-0 flex-1 overflow-hidden rounded-[22px] border-[6px] border-[#0D1030] bg-white ${tilt}`}>
              <Photo src={photos[i]} sizes="190px" />
              <svg viewBox="0 0 60 60" className="absolute top-1/2 left-1/2 w-[60px] -translate-1/2">
                <circle cx="30" cy="30" r="30" fill="#0D1030" />
                <path d="M24 18l18 12-18 12z" fill={YELLOW} />
              </svg>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
