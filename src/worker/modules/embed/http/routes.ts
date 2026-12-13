import { Hono } from "hono";
import type { AppBindings } from "../../../core/env";

/**
 * Nhúng vào cửa hàng Haravan: <div data-bo3="bai-viet/vi-sao-la-bo-3"></div><script src="https://bo3dinhduong.duyvo.win/embed.js" defer></script>
 * Script tạo iframe /embed/<đường dẫn>, tự co giãn chiều cao qua postMessage.
 */
export const embedRoutes = new Hono<AppBindings>().get("/embed.js", (c) => {
  const origin = c.env.SITE_URL;
  const js = `(function(){var O=${JSON.stringify(origin)};document.querySelectorAll('[data-bo3]').forEach(function(el){
var p=String(el.getAttribute('data-bo3')||'').replace(/[^a-z0-9\\-\\/]/gi,'');var f=document.createElement('iframe');
f.src=O+'/embed/'+p;f.loading='lazy';f.title='Bộ 3 dinh dưỡng';f.style.cssText='width:100%;border:0;min-height:480px';
f.setAttribute('sandbox','allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox');el.appendChild(f);});
addEventListener('message',function(e){if(e.origin!==O||!e.data||e.data.type!=='bo3:height')return;
document.querySelectorAll('iframe[src^="'+O+'/embed/"]').forEach(function(f){if(f.contentWindow===e.source)f.style.height=e.data.height+'px';});});})();`;
  return c.body(js, 200, { "Content-Type": "application/javascript; charset=utf-8", "Cache-Control": "public, max-age=3600" });
});
