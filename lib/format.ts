// Formatting helpers safe to use from both server and client components.
export function formatPrice(value: number): string {
  return new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 }).format(value);
}

export const NIGERIAN_STATES = [
  "Abia", "Adamawa", "Akwa Ibom", "Anambra", "Bauchi", "Bayelsa", "Benue", "Borno", "Cross River", "Delta",
  "Ebonyi", "Edo", "Ekiti", "Enugu", "FCT Abuja", "Gombe", "Imo", "Jigawa", "Kaduna", "Kano", "Katsina", "Kebbi",
  "Kogi", "Kwara", "Lagos", "Nasarawa", "Niger", "Ogun", "Ondo", "Osun", "Oyo", "Plateau", "Rivers", "Sokoto",
  "Taraba", "Yobe", "Zamfara",
];

/** Where to go after signing in: the dashboard unless asked otherwise. Only allow redirects back into this site's signed-in areas, never to another site. */
export function safeNext(value: string | null | undefined): string {
  const v = value ?? "";
  return /^\/(dashboard|marketplace|campaigns|drops)(?=$|[/?#])/.test(v) ? v : "/dashboard";
}
