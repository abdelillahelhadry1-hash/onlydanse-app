// Strings added after benchmarking other event apps: free filter, calendar feed, similar events.
import type { Lang } from "./index";

export const PAGE_DICTS_BENCH: Record<Lang, Record<string, string>> = {
  en: { bn_free: "Free", bn_free_note: "Free = the organizer lists no entry fee. Events with no price listed are not shown here.", bn_cal: "Subscribe in your calendar app", bn_more: "More events nearby" },
  fr: { bn_free: "Gratuit", bn_free_note: "Gratuit = l'organisateur indique une entrée gratuite. Les événements sans prix indiqué ne sont pas affichés ici.", bn_cal: "S'abonner dans votre application calendrier", bn_more: "Autres événements à proximité" },
  pt: { bn_free: "Grátis", bn_free_note: "Grátis = o organizador indica entrada gratuita. Eventos sem preço indicado não aparecem aqui.", bn_cal: "Subscrever na sua app de calendário", bn_more: "Mais eventos perto" },
  es: { bn_free: "Gratis", bn_free_note: "Gratis = el organizador indica entrada gratuita. Los eventos sin precio indicado no se muestran aquí.", bn_cal: "Suscribirse en tu app de calendario", bn_more: "Más eventos cerca" },
  zh: { bn_free: "免费", bn_free_note: "免费 = 主办方标明免费入场。未标明价格的活动不会显示在这里。", bn_cal: "在日历应用中订阅", bn_more: "附近更多活动" },
  ja: { bn_free: "無料", bn_free_note: "無料 = 主催者が入場無料と記載しているイベント。価格の記載がないイベントは表示されません。", bn_cal: "カレンダーアプリで購読", bn_more: "近くのイベント" },
  ko: { bn_free: "무료", bn_free_note: "무료 = 주최자가 무료 입장으로 표기한 이벤트입니다. 가격 표기가 없는 이벤트는 표시되지 않습니다.", bn_cal: "캘린더 앱에서 구독", bn_more: "근처 다른 이벤트" },
  de: { bn_free: "Kostenlos", bn_free_note: "Kostenlos = der Veranstalter nennt freien Eintritt. Veranstaltungen ohne Preisangabe werden hier nicht gezeigt.", bn_cal: "In der Kalender-App abonnieren", bn_more: "Mehr in der Nähe" },
};
