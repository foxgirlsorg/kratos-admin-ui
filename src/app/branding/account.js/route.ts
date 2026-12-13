import { NextResponse } from "next/server";
import { PICTURE_TRAITS } from "@/features/users/picture";

export const dynamic = "force-dynamic";

// Added to the account settings page of the Ory self-service UI: an upload control in place of typing an address.
const SCRIPT = `(() => {
  const input = document.querySelector(${JSON.stringify(PICTURE_TRAITS.map((name) => `input[name="traits.${name}"]`).join(","))});
  // Signed-out forms, such as registration, have nobody to save a picture for.
  if (!input || !location.pathname.endsWith("/settings")) return;
  const endpoint = new URL("me/picture", document.currentScript.src);

  const make = (tag, props) => Object.assign(document.createElement(tag), props);
  const style = make("style", { textContent: \`
    .picture-upload { display: flex; flex-wrap: wrap; align-items: center; gap: .75rem; margin: .5rem 0 1rem; font-size: .875rem; }
    .picture-upload img, .picture-upload .empty { width: 4rem; height: 4rem; border-radius: 50%; object-fit: cover; background: #262626; }
    .picture-upload button { height: 2.25rem; padding: 0 1rem; border-radius: .5rem; border: 1px solid #383838; background: #222; color: #fafafa; font: inherit; cursor: pointer; }
    .picture-upload button:disabled { opacity: .5; cursor: default; }
    .picture-upload strong, .picture-upload [role="status"] { flex-basis: 100%; margin: 0; font-weight: 500; }
    .picture-upload [role="status"]:empty { display: none; }\` });
  const box = make("div", { className: "picture-upload" });
  const preview = make("img", { alt: "" });
  const empty = make("span", { className: "empty" });
  const choose = make("button", { type: "button", textContent: "Upload picture" });
  const remove = make("button", { type: "button", textContent: "Remove" });
  const status = make("p", {});
  status.setAttribute("role", "status");
  const file = make("input", { type: "file", accept: "image/png,image/jpeg,image/webp", hidden: true });
  box.append(make("strong", { textContent: "Picture" }), preview, empty, choose, remove, file, status);

  const show = () => {
    preview.hidden = remove.hidden = !input.value;
    empty.hidden = !!input.value;
    if (input.value) preview.src = input.value;
  };

  // Cropped to a small square before it is sent, which also drops the location data photos carry.
  const shrink = async (picked) => {
    const bitmap = await createImageBitmap(picked, { imageOrientation: "from-image" });
    const side = Math.min(bitmap.width, bitmap.height);
    const canvas = make("canvas", { width: 256, height: 256 });
    canvas.getContext("2d").drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, 256, 256);
    return new Promise((done) => canvas.toBlob(done, "image/webp", 0.9));
  };

  const send = async (method, body) => {
    choose.disabled = remove.disabled = true;
    status.textContent = "Saving...";
    try {
      const response = await fetch(endpoint, { method, body, credentials: "same-origin" });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "That did not work.");
      // Kept in the form too, so saving the profile does not bring the old address back.
      input.value = result.url;
      show();
      status.textContent = result.url ? "Picture saved." : "Picture removed.";
    } catch (error) {
      status.textContent = error.message;
    }
    choose.disabled = remove.disabled = false;
  };

  choose.onclick = () => file.click();
  remove.onclick = () => send("DELETE");
  file.onchange = async () => {
    const picked = file.files[0];
    file.value = "";
    if (!picked) return;
    const form = new FormData();
    try {
      form.set("file", await shrink(picked), "picture");
    } catch {
      status.textContent = "That file is not a picture this browser can read.";
      return;
    }
    send("POST", form);
  };

  // The whole field, label included, gives way to the upload control. The input stays in the form.
  const field = input.closest('[data-testid^="node/"]') || input;
  field.before(style, box);
  field.style.display = "none";
  show();
})();
`;

export function GET() {
	return new NextResponse(SCRIPT, {
		headers: { "content-type": "text/javascript; charset=utf-8", "cache-control": "private, no-cache", "x-content-type-options": "nosniff" },
	});
}
