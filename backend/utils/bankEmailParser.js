import { GoogleGenerativeAI } from "@google/generative-ai";

const VALID_CATEGORIES = ["Food", "Travel", "Bills", "Entertainment", "Other"];

const genAI = process.env.GEMINI_API_KEY
  ? new GoogleGenerativeAI(process.env.GEMINI_API_KEY)
  : null;

const guessCategory = (text) => {
  const lower = text.toLowerCase();
  if (
    /(swiggy|zomato|ubereats|dominos|pizza|kfc|mcdonald|starbucks|cafe|restaurant|food|blinkit|zepto|instamart|grocery)/i.test(
      lower
    )
  ) {
    return "Food";
  }
  if (
    /(uber|ola|rapido|irctc|makemytrip|indigo|airasia|metro|petrol|fuel|shell|hpcl|bpcl|toll|flight|train|bus|travel)/i.test(
      lower
    )
  ) {
    return "Travel";
  }
  if (
    /(electricity|water|gas|airtel|jio|vi |vodafone|broadband|wifi|recharge|bill|emi|rent|insurance|bescom|tata power)/i.test(
      lower
    )
  ) {
    return "Bills";
  }
  if (
    /(netflix|prime video|hotstar|spotify|bookmyshow|pvr|inox|cinema|movie|youtube|steam|playstation|gaming)/i.test(
      lower
    )
  ) {
    return "Entertainment";
  }
  return "Other";
};

const regexFallbackParse = (subject = "", body = "", fallbackDate = null) => {
  const fullText = `${subject}\n${body}`.trim();
  const lower = fullText.toLowerCase();

  // Reject pure credit / refund / OTP messages unless debit keywords also appear
  const hasDebit =
    /\b(debit|debited|spent|paid|charged|withdrawn|deducted|purchase|purchased|sent|transferred|payment|upi\s*txn|transaction)\b/i.test(
      lower
    );
  const isPureCredit =
    /\b(credited|deposited|refunded|cashback received|received\s+rs|received\s+inr)\b/i.test(
      lower
    ) && !hasDebit;

  if (!hasDebit || isPureCredit) {
    return { isDebit: false };
  }

  // Match INR / Rs / ₹ / $ / USD amounts (supports commas like 1,250.50)
  const amountRegex =
    /(?:rs\.?|inr|₹|\$|usd)\s*([\d,]+(?:\.\d{1,2})?)|(?:debited\s+(?:by|with|for)\s*(?:rs\.?|inr|₹|\$)?\s*([\d,]+(?:\.\d{1,2})?))/i;
  const match = fullText.match(amountRegex);
  if (!match) {
    return { isDebit: false };
  }

  const rawNum = (match[1] || match[2] || "").replace(/,/g, "");
  const amount = parseFloat(rawNum);
  if (!amount || Number.isNaN(amount) || amount <= 0) {
    return { isDebit: false };
  }

  // Try to extract merchant / payee after "at", "to", "towards", or "info:"
  const merchantMatch = fullText.match(
    /(?:at|to|towards|info[:\s]+)\s+([A-Za-z0-9][A-Za-z0-9\s&._-]{1,35}?)(?:\s+on|\s+via|\s+ref|\s+using|\.|\n|$)/i
  );
  const merchant = merchantMatch?.[1]?.trim() || subject?.trim() || "Bank Debit";

  return {
    isDebit: true,
    amount,
    category: guessCategory(fullText),
    note: merchant.slice(0, 80),
    date: fallbackDate ? new Date(fallbackDate) : new Date(),
  };
};

export const parseBankDebitEmail = async ({
  subject = "",
  body = "",
  date = null,
}) => {
  const fullText = `Subject: ${subject}\nBody: ${body}`.trim();
  if (!fullText) return { isDebit: false };

  if (genAI) {
    try {
      const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });
      const prompt = `Analyze this email/SMS alert and determine if it is a bank/card/UPI DEBIT (money spent/paid/withdrawn).
If it is a credit, refund, OTP, or promotional message, return {"isDebit": false}.
Otherwise, return ONLY valid JSON with:
{
  "isDebit": true,
  "amount": <number>,
  "merchant": "<short merchant or payee name>",
  "category": "<one of: Food, Travel, Bills, Entertainment, Other>",
  "date": "<ISO YYYY-MM-DD if found, else null>"
}

Email content:
${fullText.slice(0, 2500)}`;

      const result = await model.generateContent(prompt);
      const text = result.response.text().trim();
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        if (!parsed.isDebit) {
          return { isDebit: false };
        }
        const amount = parseFloat(parsed.amount);
        if (amount > 0) {
          const category = VALID_CATEGORIES.includes(parsed.category)
            ? parsed.category
            : guessCategory(fullText);
          return {
            isDebit: true,
            amount,
            category,
            note: (parsed.merchant || subject || "Bank Debit")
              .toString()
              .trim()
              .slice(0, 80),
            date: parsed.date
              ? new Date(parsed.date)
              : date
                ? new Date(date)
                : new Date(),
          };
        }
      }
    } catch (err) {
      console.error("Gemini bank email parse fallback:", err.message);
    }
  }

  return regexFallbackParse(subject, body, date);
};
