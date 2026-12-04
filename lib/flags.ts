// Online events are on. Kill switch: set NEXT_PUBLIC_ONLINE_EVENTS=0 and redeploy.
export const ONLINE_ON = process.env.NEXT_PUBLIC_ONLINE_EVENTS !== "0";
