import { useLocale } from "../i18n/LocaleContext.jsx";export default function LoadingState({ label = 'Loading…' }) {const { t } = useLocale();
  return <div className="loading-state"><span className="spinner" />{label}</div>;
}
