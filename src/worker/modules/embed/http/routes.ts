import { Hono } from "hono";
import type { AppBindings } from "../../../core/env";

/**
 * Nhúng vào cửa hàng Haravan:
 * - Bài viết: <div data-bo3="bai-viet/vi-sao-la-bo-3"></div>
 * - Thẻ sản phẩm: <div data-bo3="san-pham/tao"></div>
 * Script tạo iframe /embed/<đường dẫn>, tự co giãn chiều cao qua postMessage (không thanh cuộn kép).
 */
export function buildEmbedScript(origin: string): string {
  return `(function(){var O=${JSON.stringify(origin)};document.querySelectorAll('[data-bo3]').forEach(function(el){
var p=String(el.getAttribute('data-bo3')||'').replace(/[^a-z0-9\\-\\/]/gi,'').replace(/^\\/+|\\/+$/g,'');
if(!p)return;
var f=document.createElement('iframe');
f.src=O+'/embed/'+p;f.loading='lazy';f.title='Bộ 3 dinh dưỡng';f.setAttribute('scrolling','no');
f.style.cssText='width:100%;border:0;display:block;overflow:hidden;min-height:'+(p.indexOf('san-pham/')===0?'260px':'480px');
f.setAttribute('sandbox','allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox');
el.appendChild(f);});
addEventListener('message',function(e){if(e.origin!==O||!e.data||e.data.type!=='bo3:height')return;
var h=Number(e.data.height);if(!isFinite(h)||h<=0||h>20000)return;
document.querySelectorAll('iframe[src^="'+O+'/embed/"]').forEach(function(f){if(f.contentWindow===e.source){f.style.minHeight='0';f.style.height=Math.ceil(h)+'px';}});});})();`;
}

export const embedRoutes = new Hono<AppBindings>().get("/embed.js", (c) => {
  const js = buildEmbedScript(c.env.SITE_URL);
  return c.body(js, 200, { "Content-Type": "application/javascript; charset=utf-8", "Cache-Control": "public, max-age=3600" });
});
