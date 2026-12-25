export default function Loading() {
  return (
    <div role="status" aria-label="Loading" className="flex animate-pulse flex-col gap-6 motion-reduce:animate-none">
      <div className="h-14 w-56 rounded-lg bg-[#e3e6f2]" />
      <div className="grid gap-6 xl:grid-cols-[2fr_1fr]">
        <div className="h-96 rounded-[14px] bg-[#e9ebf5]" />
        <div className="h-96 rounded-[14px] bg-[#e9ebf5]" />
      </div>
    </div>
  );
}
