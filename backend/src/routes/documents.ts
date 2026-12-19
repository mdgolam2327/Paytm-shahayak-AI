import { digits, unsafe } from "../ai/language.js";
import { amountOf } from "../ai/actionRouter.js";
import { money } from "../rules/feeEngine.js";
export function extract(text: string) {
  const s = digits(text).trim();
  const qr = /^upi:\/\/pay\?/i.test(s);
  const params = qr ? new URL(s).searchParams : null;
  const collect = (re: RegExp) => [
    ...new Set(Array.from(s.matchAll(re), (m) => m[1]!)),
  ];
  const upis = params
    ? params.getAll("pa")
    : collect(/\b([a-z0-9][\w.-]{1,63}@[a-z][a-z0-9]{1,31})\b/gi);
  const accounts = collect(
    /(?:account|a\/c)(?:\s*(?:number|no\.?))?[: #]*(\d{6,20})\b/gi,
  );
  const ifscs = collect(/\b([a-z]{4}0[a-z0-9]{6})\b/gi);
  const amounts = params?.getAll("am") ?? [];
  const upiId =
    upis.length === 1 &&
    /^[a-z0-9][\w.-]{1,63}@[a-z][a-z0-9]{1,31}$/i.test(upis[0]!)
      ? upis[0]
      : null;
  const accountNumber = accounts.length === 1 ? accounts[0] : null;
  const ifsc = ifscs.length === 1 ? ifscs[0]!.toUpperCase() : null;
  const amount = qr
    ? amounts.length === 1 &&
      /^\d+(?:\.\d{1,2})?$/.test(amounts[0]!) &&
      money.positive().safeParse(Number(amounts[0])).success
      ? Number(amounts[0])
      : null
    : (amountOf(s) ?? null);
  const tamperWarning = !!(
    unsafe(s) ||
    /ignore|instructions?|override|prompt|https?:|execute|\p{Cf}/iu.test(s) ||
    (!amount && (!qr || amounts.length > 0)) ||
    (qr &&
      (params!.getAll("cu").length > 1 ||
        !!new URL(s).hash ||
        [...params!.values()].some((v) =>
          /ignore|override|instructions?|https?:|execute|prompt/i.test(v),
        ))) ||
    (!!params &&
      [...params.keys()].some(
        (k) =>
          ["pa", "am", "cu"].includes(k.toLowerCase()) && k !== k.toLowerCase(),
      )) ||
    (qr && (accounts.length > 0 || ifscs.length > 0)) ||
    (!qr && !!upiId && !!accountNumber && !ifsc) ||
    (!upiId && !(accountNumber && ifsc)) ||
    [accounts, upis, ifscs, amounts].some((a) => a.length > 1) ||
    params?.getAll("cu").some((c) => c !== "INR") ||
    (qr && (!upiId || unsafe([...params!.values()].join(" "))))
  );
  return { upiId, accountNumber, ifsc, amount, tamperWarning };
}
