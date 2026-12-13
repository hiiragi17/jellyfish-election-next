import { THEME_STORAGE_KEY } from "./resolve";

/**
 * 初回表示のちらつき防止。<head> に埋め込み、描画の前に <html data-theme> を決める。
 * (サーバーは訪問者の時刻を知らないため。判定は resolve.ts と同じ。テストで一致を確認している)
 * 保存した選択を読むのは管理画面(`/admin` 以下)だけ。公開側はいつも時刻で決める(#73)。
 */
export const THEME_INIT_SCRIPT = `(function(){try{var m=null,p=location.pathname;if(p==="/admin"||p.indexOf("/admin/")===0)try{m=localStorage.getItem(${JSON.stringify(
  THEME_STORAGE_KEY,
)})}catch(e){}var t=m==="day"||m==="dusk"||m==="night"?m:null;if(!t){var h=new Date().getHours();t=h>=6&&h<16?"day":h>=16&&h<19?"dusk":"night"}document.documentElement.setAttribute("data-theme",t)}catch(e){document.documentElement.setAttribute("data-theme","night")}})();`;
