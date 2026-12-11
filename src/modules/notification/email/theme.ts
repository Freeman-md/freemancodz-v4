const theme = {
  brand: "Freemancodz",
  website: "https://freemanmadudili.com",
  logo: "https://freemanmadudili.com/images/logo-png/logo-dark.png",
  canvas: "#f7f8fa",
  surface: "#ffffff",
  ink: "#020c1b",
  muted: "#596271",
  line: "#dce1e9",
  accent: "#64ffda",
  detail: "#eef5f4",
};

type EmailContent = {
  subject: string;
  preview: string;
  title: string;
  paragraphs: string[];
  details: { label: string; value: string }[];
  action?: { label: string; url: string };
};

function escapeHtml(text: string) {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function themedEmail({
  subject,
  preview,
  title,
  paragraphs,
  details,
  action,
}: EmailContent) {
  const actionUrl = action && URL.parse(action.url)?.protocol === "https:" ? action.url : null;

  const detailText = details.map(({ label, value }) => label + ": " + value);

  const text = [
    title,
    ...paragraphs,
    ...detailText,
    ...(action && actionUrl ? [action.label + ": " + actionUrl] : []),
    "Questions? Reply to this email.",
    theme.brand + " · " + theme.website,
  ].join("\n\n");

  const paragraphsHtml = paragraphs
    .map(
      (paragraph) =>
        `<p style="margin:0 0 16px;color:${theme.muted};font-size:16px;line-height:1.6">${escapeHtml(paragraph)}</p>`,
    )
    .join("");

  const detailsHtml = details
    .map(
      ({ label, value }) =>
        `<tr><th scope="row" style="padding:6px 12px 6px 0;text-align:left;color:${theme.muted};font-weight:400">${escapeHtml(label)}</th><td style="padding:6px 0;color:${theme.ink};font-weight:700">${escapeHtml(value)}</td></tr>`,
    )
    .join("");

  const actionHtml =
    action && actionUrl
      ? `<a href="${escapeHtml(actionUrl)}" style="display:inline-block;margin:24px 0 0;padding:13px 22px;border-radius:24px;background-color:${theme.accent};color:${theme.ink};font-weight:700;text-decoration:none">${escapeHtml(action.label)}</a>`
      : "";

  const html = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(subject)}</title></head>
<body style="margin:0;background-color:${theme.canvas};color:${theme.ink};font:16px/1.5 Arial,Helvetica,sans-serif">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all">${escapeHtml(preview)}</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;border:1px solid ${theme.line};border-radius:20px;background-color:${theme.surface}">
<tr><td style="padding:25px 28px;border-bottom:1px solid ${theme.line}">
<a href="${theme.website}" style="color:${theme.ink}"><img src="${theme.logo}" alt="${theme.brand}" width="150" height="26" style="display:block;border:0;color:${theme.ink};font-size:16px;font-weight:700"></a>
</td></tr>
<tr><td style="padding:28px">
<h1 style="margin:0 0 14px;font-size:30px;line-height:1.15;letter-spacing:-0.025em">${escapeHtml(title)}</h1>
${paragraphsHtml}
${details.length ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td style="padding:10px 16px;border-radius:12px;background-color:${theme.detail}"><table aria-label="Details" cellspacing="0" cellpadding="0" style="font-size:14px">${detailsHtml}</table></td></tr></table>` : ""}
${actionHtml}
</td></tr>
<tr><td style="padding:19px 28px;border-top:1px solid ${theme.line};color:${theme.muted};font-size:13px">
<a href="${theme.website}" style="color:${theme.ink};font-weight:700">${theme.brand}</a><br>Questions? Reply to this email.
</td></tr>
</table>
</td></tr></table>
</body></html>`;

  return { subject, text, html };
}
