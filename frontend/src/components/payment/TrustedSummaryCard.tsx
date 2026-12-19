import { useEffect } from "react";
import { Volume2 } from "lucide-react";
import type { Payment } from "../../lib/services";
const questions: Record<string, string> = {
  "hi-IN": "क्या आप इस भुगतान के विवरण की पुष्टि करते हैं?",
  "bn-IN": "আপনি কি এই পেমেন্টের তথ্য নিশ্চিত করছেন?",
  "kn-IN": "ಈ ಪಾವತಿಯ ವಿವರಗಳನ್ನು ದೃಢೀಕರಿಸುವಿರಾ?",
};
export function TrustedSummaryCard({
  payment,
  explanation,
}: {
  payment: Payment;
  explanation: string;
}) {
  const locale = payment.locale ?? "en-IN",
    question =
      questions[locale] ??
      "Do you confirm the recipient and amount for this simulation?";
  useEffect(() => () => window.speechSynthesis?.cancel(), []);
  function speak() {
    const synth = window.speechSynthesis;
    if (!synth) return;
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(
      explanation + " " + question,
    );
    utterance.lang = locale;
    synth.speak(utterance);
  }
  return (
    <div className="summary">
      {payment.match && (
        <>
          <b>How AI Matched This Recipient</b>
          <p>{payment.match}</p>
        </>
      )}
      <div lang={locale}>
        <p>{explanation}</p>
        <strong>{question}</strong>
      </div>
      {window.speechSynthesis && (
        <button className="textlink" onClick={speak}>
          <Volume2 size={17} /> Read risk summary
        </button>
      )}
    </div>
  );
}
