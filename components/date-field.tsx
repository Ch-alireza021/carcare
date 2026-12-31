"use client";

import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ValidatedField } from "./validated-form";
import {
  asciiDateDigits, isoCalendarDay, parsePersianDate, persianDateParts, persianDateText,
  persianDigits, persianMonthDays, persianMonths,
} from "./persian-calendar";

type DateFieldProps = {
  label: string;
  name: string;
  defaultValue?: string;
  required?: boolean;
  min?: string;
  max?: string;
  className: string;
  onDateChange?: (iso: string) => void;
};

const weekdays = ["شنبه", "یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه"];

export function DateField(props: DateFieldProps) {
  const locale = useLocale();
  if (locale === "fa") return <PersianDateField {...props} />;

  const { label, onDateChange, ...input } = props;
  return <label className="block text-sm">{label}
    <ValidatedField>
      <input type="date" {...input} onChange={(event) => onDateChange?.(event.target.value)} />
    </ValidatedField>
  </label>;
}

function PersianDateField({ label, name, defaultValue = "", required, min = "0001-01-01",
  max = "9999-12-31", className, onDateChange }: DateFieldProps) {
  const t = useTranslations("ui");
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const fieldRef = useRef<HTMLDivElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);
  const [text, setText] = useState(() => persianDateText(defaultValue));
  const [value, setValue] = useState(defaultValue);
  const [view, setView] = useState<{ year: number; month: number }>();
  const [yearText, setYearText] = useState("");
  const [today, setToday] = useState("");
  const [portalTarget, setPortalTarget] = useState<HTMLElement | null>(null);
  const [placement, setPlacement] = useState<{ top: number; left: number; width: number; height: number }>();
  const isOpen = Boolean(view);
  const isAllowed = (iso: string) => /^\d{4}-/.test(iso) && iso >= min && iso <= max;
  const rangeError = value && value < min
    ? t("persianDateTooEarly", { date: persianDateText(min) })
    : value && !isAllowed(value) ? t("invalidPersianDate") : "";
  const validityMessage = rangeError || (text && !value ? t("invalidPersianDate") : "");

  useLayoutEffect(() => {
    if (!view) return;
    function reposition() {
      const field = fieldRef.current?.getBoundingClientRect();
      const popup = popupRef.current;
      if (!field || !popup) return;
      const viewport = window.visualViewport;
      const top = viewport?.offsetTop ?? 0;
      const left = viewport?.offsetLeft ?? 0;
      const bottom = top + (viewport?.height ?? window.innerHeight);
      const right = left + (viewport?.width ?? document.documentElement.clientWidth);
      const width = Math.min(field.width, 320, right - left - 16);
      const above = Math.max(0, Math.floor(field.top - top - 16));
      const below = Math.max(0, Math.floor(bottom - field.bottom - 16));
      const openAbove = below < popup.scrollHeight + 2 && above > below;
      const height = openAbove ? above : below;
      const popupTop = openAbove ? field.top - 8 - Math.min(height, popup.scrollHeight + 2) : field.bottom + 8;
      const popupLeft = Math.min(Math.max(left + 8, field.right - width), right - width - 8);
      setPlacement((current) => current?.top === popupTop && current.left === popupLeft
        && current.width === width && current.height === height
        ? current : { top: popupTop, left: popupLeft, width, height });
    }
    reposition();
    window.addEventListener("scroll", reposition, true);
    window.addEventListener("resize", reposition);
    window.visualViewport?.addEventListener("resize", reposition);
    window.visualViewport?.addEventListener("scroll", reposition);
    return () => {
      window.removeEventListener("scroll", reposition, true);
      window.removeEventListener("resize", reposition);
      window.visualViewport?.removeEventListener("resize", reposition);
      window.visualViewport?.removeEventListener("scroll", reposition);
    };
  }, [view]);

  useEffect(() => {
    inputRef.current?.setCustomValidity(validityMessage);
  }, [validityMessage]);

  useEffect(() => {
    if (isOpen) popupRef.current?.focus({ preventScroll: true });
  }, [isOpen]);

  useEffect(() => {
    const input = inputRef.current;
    const form = input?.form;
    const reset = () => {
      setText(persianDateText(defaultValue));
      setValue(defaultValue);
      setView(undefined);
      input?.setCustomValidity("");
    };
    form?.addEventListener("reset", reset);
    return () => form?.removeEventListener("reset", reset);
  }, [defaultValue]);

  function select(iso: string) {
    setText(persianDateText(iso));
    setValue(iso);
    onDateChange?.(iso);
    setView(undefined);
    inputRef.current?.setCustomValidity("");
    triggerRef.current?.focus({ preventScroll: true });
  }

  function show() {
    setPortalTarget(fieldRef.current?.closest("dialog") ?? document.body);
    const now = new Date();
    const localDate = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
    const currentDay = isoCalendarDay(localDate);
    const candidate = value || currentDay;
    const anchor = candidate < min ? min : candidate > max ? max : candidate;
    const { year, month } = persianDateParts(new Date(`${anchor}T00:00:00Z`));
    setToday(currentDay);
    setView({ year, month });
    setYearText(persianDigits.format(year));
  }

  const calendar = view ? persianMonthDays(view.year, view.month) : undefined;

  function moveMonth(amount: number) {
    if (!view) return;
    const monthIndex = view.year * 12 + view.month - 1 + amount;
    const year = Math.floor(monthIndex / 12);
    if (year < 1 || year > 9378) return;
    setView({ year, month: monthIndex % 12 + 1 });
    setYearText(persianDigits.format(year));
  }

  return (
    <div ref={fieldRef} className="relative min-w-0 text-sm" onBlur={(event) => {
      if (!event.currentTarget.contains(event.relatedTarget) && !popupRef.current?.contains(event.relatedTarget)) {
        setView(undefined);
      }
    }} onKeyDown={(event) => {
      if (event.key === "Escape" && view) {
        event.preventDefault();
        event.stopPropagation();
        setView(undefined);
        triggerRef.current?.focus({ preventScroll: true });
      }
    }}>
      <label htmlFor={id} className="block">{label}</label>
      <div className="relative">
        <ValidatedField error={rangeError} customMessage={validityMessage}>
          <input ref={inputRef} id={id} required={required} value={text} dir="ltr" inputMode="text"
            autoComplete="off" placeholder="۱۴۰۵/۰۱/۰۱" className={`${className} !pr-12 text-right`}
            onChange={(event) => {
              const next = event.target.value;
              const iso = parsePersianDate(next);
              setText(next);
              setValue(iso);
              onDateChange?.(isAllowed(iso) ? iso : "");
            }}
            onBlur={() => { if (value) setText(persianDateText(value)); }} />
        </ValidatedField>
        <input type="hidden" name={name} value={isAllowed(value) ? value : ""} />
        <button ref={triggerRef} type="button" aria-label={t("openPersianCalendar", { label })}
          aria-expanded={Boolean(view)} aria-controls={`${id}-calendar`}
          onClick={() => view ? setView(undefined) : show()}
          className="absolute start-0 top-0 grid h-11 w-11 place-items-center rounded-s-lg text-slate-700 hover:bg-orange-50">
          <CalendarDays size={18} aria-hidden="true" />
        </button>
      </div>
      {view && calendar && portalTarget && createPortal(
        <div ref={popupRef} id={`${id}-calendar`} tabIndex={-1} role="group" aria-label={t("persianCalendar")}
          style={placement ? { top: placement.top, left: placement.left, width: placement.width, maxHeight: placement.height }
            : { visibility: "hidden", width: "min(320px, calc(100vw - 16px))" }}
          className="fixed z-30 overflow-y-auto overscroll-contain rounded-xl border border-slate-200 bg-white p-2 text-sm shadow-lg sm:p-3">
          <div className="flex items-center justify-between gap-1">
            <button type="button" aria-label={t("previousMonth")} disabled={view.year === 1 && view.month === 1}
              className="grid min-h-11 w-9 shrink-0 place-items-center rounded-lg hover:bg-slate-100 disabled:opacity-40"
              onClick={() => moveMonth(-1)}><ChevronRight size={18} aria-hidden="true" /></button>
            <select aria-label={t("calendarMonth")} value={view.month} className="min-h-11 min-w-0 rounded-lg border border-slate-300 px-1"
              onChange={(event) => setView({ ...view, month: Number(event.target.value) })}>
              {persianMonths.map((month, index) => <option key={month} value={index + 1}>{month}</option>)}
            </select>
            <input aria-label={t("calendarYear")} value={yearText} dir="ltr" inputMode="numeric" maxLength={4}
              className="min-h-11 w-14 min-w-0 rounded-lg border border-slate-300 text-center"
              onKeyDown={(event) => { if (event.key === "Enter") event.preventDefault(); }}
              onBlur={() => setYearText(persianDigits.format(view.year))}
              onChange={(event) => {
                const next = asciiDateDigits(event.target.value);
                if (!/^\d{0,4}$/.test(next)) return;
                setYearText(next.replace(/\d/g, (digit) => persianDigits.format(Number(digit))));
                const year = Number(next);
                if (next.length === 4 && year >= 1 && year <= 9378) setView({ ...view, year });
              }} />
            <button type="button" aria-label={t("nextMonth")} disabled={view.year === 9378 && view.month === 12}
              className="grid min-h-11 w-9 shrink-0 place-items-center rounded-lg hover:bg-slate-100 disabled:opacity-40"
              onClick={() => moveMonth(1)}><ChevronLeft size={18} aria-hidden="true" /></button>
          </div>
          <div className="mt-2 grid grid-cols-7 items-center text-center">
            {weekdays.map((day) => <span key={day} aria-hidden="true" title={day} className="py-2 text-xs text-slate-600">{day[0]}</span>)}
            {Array.from({ length: calendar.offset }, (_, index) => <span key={index} aria-hidden="true" />)}
            {calendar.days.map((iso, index) => {
              const day = persianDigits.format(index + 1);
              return <button key={iso} type="button" disabled={!isAllowed(iso)} aria-pressed={iso === value}
                aria-current={iso === today ? "date" : undefined}
                aria-label={`${day} ${persianMonths[view.month - 1]} ${persianDigits.format(view.year)}`}
                className="min-h-11 rounded-lg hover:bg-orange-50 disabled:opacity-30 aria-pressed:bg-[var(--accent)] aria-pressed:font-bold"
                onClick={() => select(iso)}>{day}</button>;
            })}
          </div>
          <div className="mt-1 flex justify-between border-t border-slate-100">
            <button type="button" disabled={!isAllowed(today)} onClick={() => select(today)}
              className="min-h-11 px-2 font-semibold text-orange-900 disabled:opacity-40">{t("calendarToday")}</button>
            {!required && <button type="button" onClick={() => select("")} className="min-h-11 px-2 text-slate-700">{t("calendarClear")}</button>}
          </div>
        </div>,
        portalTarget,
      )}
    </div>
  );
}
