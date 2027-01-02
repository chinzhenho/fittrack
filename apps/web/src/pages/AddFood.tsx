import { foodName, foodText, mealName, sourceText } from '../lib/foodNames';
import {
  choiceOf,
  choiceText,
  portionChoices,
  portionText,
  seenPortion,
  servingPortion,
  type Portion,
} from '../lib/portions';
import { AI_CONSENT_KEY } from '../lib/aiConsent';
import { Glyph, type IconName } from '../components/Icons';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation, useSearchParams } from 'react-router';
import { CameraScreen } from '../components/CameraScreen';
import { Picker } from '../components/Picker';
import { useToast } from '../components/Toast';
import {
  BackButton,
  Button,
  Card,
  cardClass,
  Check,
  inputClass,
  InputRow,
  List,
  mainClass,
  PageTitle,
  rowsClass,
  Segmented,
  sideClass,
  splitClass,
  Stepper,
  TabRow,
  textLinkClass,
} from '../components/ui';
import { addCustomFood, logFood, removeMeal } from '../data/actions';
import { AI_ERROR_TEXT, analyzeFoodPhoto, type AiPhotoError } from '../data/aiPhoto';
import { takePendingPhoto, type PendingPhoto } from '../data/pendingPhoto';
import { useAuth } from '../data/auth';
import { BUILT_IN_FOODS } from '../data/foods';
import { EXTRA_FOODS } from '../data/foodsExtra';
import { newId, update, useAppState } from '../data/store';
import type { Food, MealType } from '../data/types';
import { dayFromUrl, formatDay, localToday } from '../lib/dates';
import { fmt1, fmtInt } from '../lib/format';
import { foodForAiItem, type AiFoodResult } from '../logic/aiFood';
import {
  eatenTogether,
  foodKey,
  frequentFoods,
  pastMeals,
  recentFoods,
  type PastMeal,
} from '../logic/foodLists';
import { searchFoods } from '../logic/foodSearch';
import {
  MEAL_LABELS,
  MEAL_TYPES,
  nutrientsFor,
  sumNutrients,
  validateCustomFood,
  type CustomFoodError,
  mealForHour,
} from '../logic/nutrition';
import { useFinish } from '../lib/nav';
import { t, tr } from '../lib/i18n';

const ERROR_TEXT: Record<CustomFoodError, string> = tr({
  name: 'Enter a food name.',
  kcal: 'Calories per 100 g must be 0 to 900 kcal.',
  macro: 'Protein, carbs and fat per 100 g must each be 0 to 100 g.',
  macroSum: 'Protein, carbs and fat per 100 g cannot add up to more than 100 g.',
  sodium: 'Sodium must be 0 to 40,000 mg.',
});

/** Shown until something has been logged: dishes from the food database. */
const COMMON = ['nasi lemak', 'roti canai', 'chicken rice', 'fried rice', 'apple'];

const PORTIONS = [
  { value: '0.5', label: '½' },
  { value: '1', label: '1x' },
  { value: '1.5', label: '1½' },
  { value: '2', label: '2x' },
] as const;

/** A ticked food: `base` grams are one portion of it. */
interface Chosen {
  food: Food;
  base: number;
  portion: number;
}
const gramsOf = (c: Chosen) => Math.round(c.base * c.portion * 10) / 10;

/** The usual serving, or 100 g for foods without one. */
const usualGrams = (f: Food) => f.servings?.[0]?.grams ?? 100;

export function AddFood() {
  const s = useAppState();
  const [params] = useSearchParams();
  const finish = useFinish();
  const { key } = useLocation();
  const toast = useToast();
  const date = dayFromUrl(params.get('date'), localToday());
  const [meal, setMeal] = useState<MealType>(
    () => MEAL_TYPES.find((m) => m === params.get('meal')) ?? mealForHour(new Date().getHours()),
  );
  const [selected, setSelected] = useState<Food | null>(null);
  const [grams, setGrams] = useState('100');
  const [creating, setCreating] = useState(false);
  const [label, setLabel] = useState('');
  const [query, setQuery] = useState('');
  const hide = s.profile?.hideNumbers ?? false;
  // A photo being looked at takes over the page; a new round puts it away.
  const [photoOpen, setPhotoOpen] = useState<PhotoView>(null);
  const [photoRound, setPhotoRound] = useState(0);

  const allFoods = useMemo(
    () => [...s.customFoods, ...BUILT_IN_FOODS, ...EXTRA_FOODS],
    [s.customFoods],
  );
  const [tab, setTab] = useState<'recent' | 'often' | 'meals'>('recent');
  const lists = useMemo(() => {
    const last = t('Last time');
    return {
      recent: recentFoods(s.meals, allFoods, last),
      often: frequentFoods(s.meals, allFoods, last),
      meals: pastMeals(s.meals, allFoods, last),
    };
  }, [s.meals, allFoods]);
  const findMissing = (query: string, listed: Food[]) => {
    if (query.trim()) return searchFoods(allFoods, query, 6);
    const seen = new Set(listed.map((f) => foodKey(f.id, f.name)));
    return [...eatenTogether(listed, s.meals, allFoods, t('Last time')), ...lists.recent]
      .filter((f) => {
        const key = foodKey(f.id, f.name);
        return !seen.has(key) && seen.add(key);
      })
      .slice(0, 5);
  };
  const [showAll, setShowAll] = useState(false);
  // Foods ticked in the lists, each with its own portion.
  const [chosen, setChosen] = useState<Chosen[]>([]);
  const chosenKcal = chosen.reduce((a, c) => a + nutrientsFor(c.food.per100g, gramsOf(c)).kcal, 0);
  const searching = query.trim() !== '';
  const g = Number(grams);
  const gramsOk = g > 0 && g <= 5000;
  const where = meal === 'snack' && label.trim() ? label.trim() : MEAL_LABELS[meal];
  const backToDiary = () => finish(date === localToday() ? '/today' : `/today?date=${date}`);
  // What the arrow closes before it leaves the page.
  const closeOpen = selected
    ? () => setSelected(null)
    : creating
      ? () => setCreating(false)
      : photoOpen
        ? () => setPhotoRound((n) => n + 1)
        : null;

  // A photo taken from the menu while this page is open: make room for it.
  useEffect(() => {
    setSelected(null);
    setCreating(false);
    setQuery('');
  }, [key]);

  const pick = (f: Food) => {
    setSelected(f);
    setGrams(String(Math.round(f.servings?.[0]?.grams ?? 100)));
  };

  const log = (food: Food, amount: number) => {
    const id = newId();
    update((x) =>
      logFood(x, {
        id,
        date,
        meal,
        food,
        grams: amount,
        now: new Date().toISOString(),
        ...(meal === 'snack' && { label }),
      }),
    );
    return id;
  };

  // Foods still ticked wait in the list; without any, the job is done.
  const afterAdding = (rest: Chosen[]) => {
    if (rest.length === 0) return backToDiary();
    setChosen(rest);
    setSelected(null);
    setQuery('');
    setPhotoRound((n) => n + 1);
  };

  const add = () => {
    if (!selected || !gramsOk) return;
    log(selected, g);
    toast({ text: t('Added to {where}: {name}', { where, name: foodName(selected) }) });
    afterAdding(chosen.filter((c) => c.food.id !== selected.id));
  };

  // The + in a list ticks a food, a second tap takes it off again. A whole meal ticks all of its.
  const isOn = (id: string) => chosen.some((c) => c.food.id === id);
  const toggle = (items: { food: Food; grams: number }[]) => {
    const ids = items.map((x) => x.food.id);
    const off = ids.every(isOn);
    setChosen((list) => [
      ...list.filter((c) => !ids.includes(c.food.id)),
      ...(off ? [] : items.map((x) => ({ food: x.food, base: x.grams, portion: 1 }))),
    ]);
  };
  const setPortion = (ids: string[], portion: number) =>
    setChosen((list) => list.map((c) => (ids.includes(c.food.id) ? { ...c, portion } : c)));
  const portionOf = (ids: string[]) => chosen.find((c) => c.food.id === ids[0])?.portion ?? 1;
  const portionPicker = (ids: string[]) => (
    <Segmented
      label={t('Portion size')}
      className="mb-3 animate-fade"
      value={String(portionOf(ids))}
      options={[...PORTIONS]}
      onChange={(v) => setPortion(ids, Number(v))}
    />
  );
  const foodList = (foods: Food[]) => (
    <FoodList
      hide={hide}
      foods={foods}
      chosen={chosen}
      onPick={pick}
      onToggle={(f) => toggle([{ food: f, grams: usualGrams(f) }])}
      portion={(f) => portionPicker([f.id])}
    />
  );

  const addChosen = () => {
    const ids = chosen.map((c) => log(c.food, gramsOf(c)));
    toast({
      text:
        chosen.length === 1
          ? t('Added to {where}: {name}', { where, name: foodName(chosen[0]!.food) })
          : hide
            ? t('Added {n} items to {where}', { n: ids.length, where })
            : t('Added {n} items to {where}, about {kcal} kcal', {
                n: ids.length,
                where,
                kcal: fmtInt(chosenKcal),
              }),
      actionLabel: t('Undo'),
      onAction: () => update((x) => ids.reduce((y, id) => removeMeal(y, id), x)),
    });
    backToDiary();
  };

  const mealPill = (
    <Picker
      label={t('Meal')}
      value={meal}
      options={MEAL_TYPES.map((m) => ({ value: m, label: MEAL_LABELS[m] }))}
      onChange={setMeal}
      className="press flex min-h-11 items-center gap-1.5 rounded-full bg-mint pr-3 pl-4 font-semibold text-emerald-strong dark:text-emerald"
    >
      {MEAL_LABELS[meal]}
      <Glyph name="chevronDown" className="size-4" strokeWidth={2.2} />
    </Picker>
  );
  const snackName = meal === 'snack' && (
    <div className="space-y-2.5">
      <input
        aria-label={t('Name this meal')}
        maxLength={20}
        placeholder={t('Name this meal, e.g. tea time (optional)')}
        value={label}
        onChange={(e) => setLabel(e.target.value)}
        className={`${inputClass} !mt-0`}
      />
      <div className="flex flex-wrap gap-2">
        {[t('Tea time'), t('Supper'), t('Drink'), t('Fruit')].map((x) => (
          <button
            key={x}
            type="button"
            aria-pressed={label === x}
            onClick={() => setLabel(label === x ? '' : x)}
            className={chipClass(label === x)}
          >
            {x}
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <div className={`space-y-4 ${photoOpen ? '' : 'mx-auto lg:max-w-[42rem]'}`}>
      <PageTitle
        right={mealPill}
        back={<BackButton fallback="/today" {...(closeOpen && { onClick: closeOpen })} />}
        {...(date !== localToday() && {
          sub: t('For {v1}', { v1: formatDay(date, localToday()) }),
        })}
      >
        {photoOpen === 'working'
          ? t('Analyzing Photo')
          : photoOpen === 'result'
            ? t('Food result')
            : t('Add food')}
      </PageTitle>
      {snackName}
      {selected ? (
        <Card className="animate-pop space-y-4">
          <div>
            <h2 className="text-[1.375rem] leading-tight font-semibold">{foodName(selected)}</h2>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              {selected.source === 'usda'
                ? t('Source: {sourceRef} (verified)', {
                    sourceRef: sourceText(selected.sourceRef),
                  })
                : selected.source === 'sgfoodid'
                  ? t('Source: Singapore Health Promotion Board {sourceRef}', {
                      sourceRef: sourceText(selected.sourceRef),
                    })
                  : selected.source === 'ai'
                    ? t('Source: {sourceRef}', { sourceRef: sourceText(selected.sourceRef) })
                    : t('Source: your own entry from a food label')}
            </p>
            {selected.description && (
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                {foodText(selected.description)}
              </p>
            )}
          </div>
          {selected.servings?.map((sv) => (
            <div key={sv.label}>
              <p className="mb-2 text-sm">
                {t('{label}: about {g} g', { label: foodText(sv.label), g: fmtInt(sv.grams) })}
              </p>
              <div className="flex gap-2 [&>button]:flex-1 [&>button]:px-0">
                {[0.5, 1, 1.5, 2].map((m) => (
                  <Button
                    key={m}
                    variant={g === Math.round(sv.grams * m * 10) / 10 ? 'primary' : 'secondary'}
                    aria-pressed={g === Math.round(sv.grams * m * 10) / 10}
                    onClick={() => setGrams(String(Math.round(sv.grams * m * 10) / 10))}
                  >
                    {m} ×
                  </Button>
                ))}
              </div>
            </div>
          ))}
          <Stepper
            label={t('Amount')}
            unit="g"
            step={10}
            fallback={100}
            value={grams}
            onChange={setGrams}
            error={gramsOk ? null : t('Must be 1 to 5000 g')}
          />
          {gramsOk && !hide && <NutrientLine food={selected} grams={g} />}
          <div className="flex gap-3">
            <Button variant="secondary" onClick={() => setSelected(null)}>
              {t('Back')}
            </Button>
            <Button className="flex-1" disabled={!gramsOk} onClick={add}>
              {t('Add to {where}', { where })}
            </Button>
          </div>
        </Card>
      ) : creating ? (
        <CustomFoodForm
          onCancel={() => setCreating(false)}
          onSave={(food) => {
            update((x) => addCustomFood(x, food));
            setCreating(false);
            pick(food);
          }}
        />
      ) : (
        <>
          <PhotoCard
            key={`${key} ${photoRound}`}
            open={photoOpen}
            onOpen={setPhotoOpen}
            hide={hide}
            onManual={() => setPhotoRound((n) => n + 1)}
            onType={() => setCreating(true)}
            hidden={searching}
            findMissing={findMissing}
            search={
              <div className="relative">
                <Glyph
                  name="search"
                  className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-slate-500 dark:text-slate-400"
                />
                <input
                  type="search"
                  aria-label={t('Search food')}
                  placeholder={t('Search food, e.g. nasi lemak')}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className="edge block min-h-13 w-full rounded-2xl bg-card pr-3 pl-11.5 text-[1.0625rem] placeholder:text-slate-500 focus:ring-2 focus:ring-emerald-strong focus:outline-none dark:placeholder:text-slate-400 dark:focus:ring-emerald"
                />
              </div>
            }
            where={where}
            meal={meal}
            onMeal={setMeal}
            onLog={(items) => {
              for (const it of items) log(it.food, it.grams);
              const kcal = items.reduce(
                (t, it) => t + nutrientsFor(it.food.per100g, it.grams).kcal,
                0,
              );
              toast({
                text: hide
                  ? t('Added to {where}', { where })
                  : t(
                      items.length === 1
                        ? 'Added {n} item to {where}, about {kcal} kcal'
                        : 'Added {n} items to {where}, about {kcal} kcal',
                      { n: items.length, where, kcal: fmtInt(kcal) },
                    ),
              });
              afterAdding(chosen);
            }}
          />
          {!photoOpen && (
            <>
              {searching ? (
                foodList(searchFoods(allFoods, query))
              ) : lists.recent.length === 0 ? (
                <section>
                  <h2 className="mb-2.5 text-[1.0625rem] font-semibold">{t('Try these')}</h2>
                  {foodList(COMMON.flatMap((name) => searchFoods(BUILT_IN_FOODS, name, 1)))}
                </section>
              ) : (
                <section>
                  <TabRow
                    label={t('Foods you ate')}
                    value={tab}
                    options={[
                      { value: 'recent', label: t('Recent') },
                      { value: 'often', label: t('Often eaten') },
                      { value: 'meals', label: t('Whole meals') },
                    ]}
                    onChange={(v) => {
                      setTab(v);
                      setShowAll(false);
                    }}
                  />
                  {lists[tab].length === 0 ? (
                    <p className="py-6 text-center text-slate-600 dark:text-slate-300">
                      {tab === 'often'
                        ? t('Foods you log on two days or more appear here.')
                        : t('Meals with two foods or more appear here.')}
                    </p>
                  ) : tab === 'meals' ? (
                    <MealList
                      hide={hide}
                      meals={showAll ? lists.meals : lists.meals.slice(0, 6)}
                      isOn={(m) => m.items.every((x) => isOn(x.food.id))}
                      onToggle={(m) => toggle(m.items)}
                      portion={(m) => portionPicker(m.items.map((x) => x.food.id))}
                    />
                  ) : (
                    foodList(showAll ? lists[tab] : lists[tab].slice(0, 6))
                  )}
                  {lists[tab].length > 6 && (
                    <button
                      type="button"
                      aria-expanded={showAll}
                      onClick={() => setShowAll((v) => !v)}
                      className={`${textLinkClass} mt-1 w-full justify-center`}
                    >
                      {showAll ? t('Show less') : t('See all')}
                    </button>
                  )}
                </section>
              )}
              {/* Only once something is ticked; stays in reach while the lists scroll. */}
              {chosen.length > 0 && (
                <AddBar
                  kcal={hide ? null : chosenKcal}
                  count={chosen.length}
                  where={where}
                  onAdd={addChosen}
                />
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}

const chipClass = (on: boolean) =>
  `press min-h-11 rounded-full px-4 text-[0.9375rem] ring-inset ${on ? 'bg-mint font-semibold text-emerald-strong ring-[1.5px] ring-emerald-strong dark:text-emerald dark:ring-emerald' : 'bg-card ring-1 ring-slate-200 dark:ring-white/15'}`;

/** What is about to be added, at the bottom of the screen. */
function AddBar({
  kcal,
  count,
  where,
  onAdd,
}: {
  /** Null while numbers are hidden. */
  kcal: number | null;
  count: number;
  where: string;
  onAdd: () => void;
}) {
  const items = count === 1 ? t('1 food') : t('{n} foods', { n: count });
  return (
    <div className="z-20 flex animate-fade items-center justify-between gap-4 border-t border-slate-200 bg-card px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 sm:px-6 lg:sticky lg:bottom-4 lg:rounded-2xl lg:border lg:px-5 lg:pb-3 dark:border-white/10">
      <p aria-live="polite" className="min-w-0 leading-tight">
        <span className="block text-[1.0625rem] font-bold whitespace-nowrap tabular-nums sm:text-[1.1875rem]">
          {kcal === null ? items : t('about {kcal} kcal', { kcal: fmtInt(kcal) })}
        </span>
        {kcal !== null && (
          <span className="block text-sm text-slate-500 dark:text-slate-400">{items}</span>
        )}
      </p>
      <Button className="min-w-36 shrink-0" disabled={count === 0} onClick={onAdd}>
        {t('Add to {where}', { where })}
      </Button>
    </div>
  );
}

/** The usual serving and its weight, e.g. "1 plate · 350 g". */
function servingText(f: Food): string {
  const sv = f.servings?.[0];
  const g = `${fmtInt(usualGrams(f))} g`;
  return sv ? `${foodText(sv.label)} · ${g}` : g;
}

/** The calories at the right end of a row, under each other in every list. */
function RowKcal({ kcal }: { kcal: number }) {
  return (
    <span className="shrink-0 text-[0.9375rem] tabular-nums">
      {fmtInt(kcal)} {t('kcal')}
    </span>
  );
}

const readConsent = () => {
  try {
    return localStorage.getItem(AI_CONSENT_KEY) === '1';
  } catch {
    return false;
  }
};

type PhotoView = 'working' | 'result' | 'failed' | null;

type PhotoState =
  | { status: 'idle' }
  | { status: 'working' }
  | { status: 'done'; result: AiFoodResult; remaining: number }
  | { status: 'error'; error: AiPhotoError; reason?: string | undefined };

/** A food in the result: `grams` is all of it, before "how much did you eat". */
interface Line {
  food: Food;
  portion: Portion;
  grams: number;
  include: boolean;
}

const SHARES = [
  { value: '0.25', label: '¼' },
  { value: '0.5', label: '½' },
  { value: '0.75', label: '¾' },
] as const;

/** Photo -> AI estimate -> user checks items and amounts -> logged to the meal. */
function PhotoCard({
  where,
  meal,
  search,
  hidden,
  open,
  hide,
  onOpen,
  onManual,
  onType,
  onMeal,
  onLog,
  findMissing,
}: {
  where: string;
  meal: MealType;
  search: ReactNode;
  /** During a search only the search box shows; a photo being analysed carries on. */
  hidden: boolean;
  /** A photo is being looked at: only that shows. */
  open: PhotoView;
  hide: boolean;
  onOpen: (open: PhotoView) => void;
  /** Puts the photo away. */
  onManual: () => void;
  /** Opens the form for a food label. */
  onType: () => void;
  onMeal: (m: MealType) => void;
  onLog: (items: { food: Food; grams: number }[]) => void;
  /** Foods for these words; without any, what this person usually has with `listed`. */
  findMissing: (query: string, listed: Food[]) => Food[];
}) {
  const signedIn = useAuth().status === 'signedIn';
  const [consent, setConsent] = useState(readConsent);
  const [asking, setAsking] = useState(false);
  const [state, setState] = useState<PhotoState>({ status: 'idle' });
  const [lines, setLines] = useState<Line[]>([]);
  const [share, setShare] = useState(1);
  // The food whose amount is being changed, and whether that is in grams.
  const [editing, setEditing] = useState<number | null>(null);
  const [exact, setExact] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [photo, setPhoto] = useState<File | null>(null);
  const [hint, setHint] = useState('');
  const [camera, setCamera] = useState(false);
  const stop = useRef<AbortController | null>(null);
  const fromCamera = useRef(false);
  useEffect(
    () => () => {
      stop.current?.abort();
      onOpen(null);
    },
    [onOpen],
  );
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );

  // A photo taken with the camera button waits here until consent is given.
  const [waiting, setWaiting] = useState<PendingPhoto | null>(() =>
    signedIn ? takePendingPhoto() : null,
  );

  const onFile = async (file: File | undefined, note?: string) => {
    if (!file) return;
    setWaiting(null);
    if (file !== photo) {
      setPhoto(file);
      setPreview(URL.createObjectURL(file));
      if (note === undefined) setHint('');
    }
    stop.current?.abort();
    const mine = new AbortController();
    stop.current = mine;
    setState({ status: 'working' });
    onOpen('working');
    window.scrollTo?.(0, 0);
    const r = await analyzeFoodPhoto(file, note, mine.signal);
    if (mine.signal.aborted) return; // put away, or another photo came in between
    if (!r.ok) {
      setState({ status: 'error', error: r.error, reason: r.reason });
      onOpen('failed');
      return;
    }
    setLines(
      r.result.items.map((i) => {
        const food = foodForAiItem(i, r.result.model);
        return { food, portion: seenPortion(i, food), grams: i.grams, include: true };
      }),
    );
    setShare(1);
    setEditing(null);
    setState({ status: 'done', result: r.result, remaining: r.remaining });
    onOpen('result');
  };

  useEffect(() => {
    if (waiting && consent) {
      // The note typed in the camera goes with the first analysis and stays editable.
      fromCamera.current = waiting.source !== 'album';
      setHint(waiting.note);
      void onFile(waiting.file, waiting.note || undefined);
    }
    // Runs once a waiting photo can be sent; onFile only depends on stable setters.
  }, [waiting, consent]);

  const done = state.status === 'done' ? state : null;
  const eaten = (l: Line) => Math.round(l.grams * share * 10) / 10;
  const valid = (l: Line) => eaten(l) > 0 && eaten(l) <= 5000;
  const chosen = lines.filter((l) => l.include && valid(l));
  const total = sumNutrients(
    chosen.map((l) => ({ nutrients: nutrientsFor(l.food.per100g, eaten(l)) })),
  );
  // Back to where the photo came from: the camera, or this page for one from the album.
  const cancel = () => {
    stop.current?.abort();
    setState({ status: 'idle' });
    onOpen(null);
    if (fromCamera.current) setCamera(true);
  };
  const setLine = (i: number, change: Partial<Line>) =>
    setLines((list) => list.map((x, j) => (j === i ? { ...x, ...change } : x)));
  // A photo from the album is looked at straight away, like one from the camera.
  const fromAlbum = (label: string, className: string, children: ReactNode) => (
    <label
      className={`${className} cursor-pointer has-focus-visible:outline-2 has-focus-visible:outline-emerald`}
    >
      {children}
      <input
        type="file"
        accept="image/*"
        aria-label={label}
        className="sr-only"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          fromCamera.current = false;
          void onFile(f);
        }}
      />
    </label>
  );

  const busy = state.status === 'working';
  const wayClass =
    'press flex min-h-21 w-full flex-col items-center justify-center gap-1.5 rounded-2xl bg-mint px-1 text-center text-[0.9375rem] leading-tight font-semibold';
  const way = (icon: IconName, text: string) => (
    <>
      <Glyph name={icon} className="size-6.5 text-emerald-strong dark:text-emerald" />
      {text}
    </>
  );

  if (open && state.status !== 'idle') {
    const again = photo && (
      <form
        className="relative"
        onSubmit={(e) => {
          e.preventDefault();
          if (hint.trim()) void onFile(photo, hint);
        }}
      >
        <input
          value={hint}
          maxLength={120}
          aria-label={t('Note for the AI')}
          placeholder={t('Something wrong? Tell the AI')}
          enterKeyHint="send"
          onChange={(e) => setHint(e.target.value)}
          className="edge block min-h-13 w-full rounded-2xl bg-card pr-14 pl-4 text-[1.0625rem] placeholder:text-slate-500 focus:ring-2 focus:ring-emerald-strong focus:outline-none dark:placeholder:text-slate-400 dark:focus:ring-emerald"
        />
        <button
          type="submit"
          aria-label={t('Re-analyse')}
          disabled={hint.trim() === ''}
          className="press absolute top-1 right-1 flex size-11 items-center justify-center rounded-full bg-action text-white disabled:bg-mint disabled:text-emerald-strong dark:disabled:text-emerald"
        >
          <Glyph name="arrowUp" className="size-5" strokeWidth={2.2} />
        </button>
      </form>
    );
    return (
      <div className={`${splitClass} gap-y-5`}>
        {preview && (
          <div className={`${sideClass} relative overflow-hidden rounded-2xl`}>
            <img
              src={preview}
              alt={t('Your food photo')}
              className={`${busy ? 'aspect-[4/3]' : 'aspect-[2/1] lg:aspect-[4/3]'} w-full animate-fade object-cover`}
            />
            {busy && (
              <span aria-hidden="true" className="absolute inset-0 bg-black/20">
                <span className="scan-line" />
              </span>
            )}
            {!busy &&
              fromAlbum(
                t('Another photo'),
                'press absolute right-3 bottom-3 flex min-h-11 items-center rounded-full bg-black/65 px-4 text-[0.9375rem] font-semibold text-white',
                t('Another photo'),
              )}
          </div>
        )}
        <div className={`${mainClass} space-y-5`}>
          {state.status === 'working' && <Waiting onCancel={cancel} onManual={onManual} />}
          {state.status === 'error' && (
            <div className="space-y-5 text-center">
              <Glyph
                name="info"
                className="mx-auto size-12 text-[#b25e00] dark:text-[#ffb340]"
                strokeWidth={1.6}
              />
              <div role="alert">
                <h2 className="text-[1.375rem] leading-tight font-bold">
                  {state.error === 'unavailable'
                    ? t('AI is currently busy')
                    : state.error === 'network'
                      ? t('No connection')
                      : t("The photo wasn't analyzed")}
                </h2>
                <p className="mx-auto mt-2 max-w-[36ch] text-balance text-slate-600 dark:text-slate-300">
                  {AI_ERROR_TEXT[state.error]}
                </p>
              </div>
              {state.reason && (
                <p className="text-xs break-words text-slate-600 dark:text-slate-300">
                  {t('Reason')}: {state.reason}
                </p>
              )}
              <div className="space-y-3">
                {/* The same photo and note can be sent again. */}
                {photo && ['unavailable', 'network', 'rate'].includes(state.error) && (
                  <Button
                    className="w-full"
                    onClick={() => void onFile(photo, hint.trim() || undefined)}
                  >
                    {t('Try again')}
                  </Button>
                )}
                <Button variant="outline" className="w-full" onClick={onManual}>
                  {t('Add Manually')}
                </Button>
              </div>
            </div>
          )}
          {done && !done.result.isFood && (
            <>
              <p role="alert">{t("This doesn't look like food. Please try another photo.")}</p>
              {again}
            </>
          )}
          {done && done.result.isFood && (
            <>
              {done.result.confidence === 'low' && (
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  {t("The AI isn't sure. Please check the names and amounts.")}
                </p>
              )}
              <ul className={rowsClass}>
                {lines.map((l, i) => {
                  const g = l.include ? eaten(l) : 0;
                  const name = foodName(l.food);
                  const n = l.include && valid(l) ? nutrientsFor(l.food.per100g, g) : null;
                  const now = choiceOf(l.portion, l.grams);
                  const choices = portionChoices(l.portion).map((c) => ({
                    value: String(c),
                    label: choiceText(l.portion, c),
                  }));
                  const choose = (c: string) => {
                    setExact(false);
                    setLine(i, { include: true, grams: Number(c) * l.portion.per });
                  };
                  const label = t('Amount of {name}', { name });
                  const value = l.include && now !== undefined ? String(now) : '';
                  return (
                    <li key={`${l.food.id}-${i}`}>
                      <button
                        type="button"
                        aria-expanded={editing === i}
                        onClick={() => {
                          setEditing(editing === i ? null : i);
                          setExact(false);
                        }}
                        className="flex min-h-16 w-full items-center gap-3 py-2 text-left"
                      >
                        <span
                          className={`flex min-w-0 flex-1 items-center gap-3 ${l.include ? '' : 'opacity-45'}`}
                        >
                          <span className="min-w-0 flex-1">
                            <span className="block leading-snug font-semibold">{name}</span>
                            {n && !hide && (
                              <span className="block text-sm text-slate-500 tabular-nums dark:text-slate-400">
                                {t('about {kcal} kcal', { kcal: fmtInt(n.kcal) })}
                              </span>
                            )}
                          </span>
                        </span>
                        <span className="press flex min-h-10 shrink-0 items-center gap-1 rounded-full bg-mint pr-2.5 pl-3.5 text-[0.9375rem] font-semibold text-emerald-strong tabular-nums dark:text-emerald">
                          {!l.include
                            ? t('Left out')
                            : now === undefined
                              ? `${fmtInt(g)} g`
                              : portionText(l.portion, now, l.food.name)}
                          <Glyph
                            name="chevronDown"
                            className={`size-4 transition-transform ${editing === i ? 'rotate-180' : ''}`}
                            strokeWidth={2.2}
                          />
                        </span>
                      </button>
                      {editing === i && (
                        <div className="animate-fade pb-3">
                          {choices.length > 6 ? (
                            <div role="group" aria-label={label} className="flex flex-wrap gap-2">
                              {choices.map((c) => (
                                <button
                                  key={c.value}
                                  type="button"
                                  aria-pressed={c.value === value}
                                  onClick={() => choose(c.value)}
                                  className={chipClass(c.value === value)}
                                >
                                  {c.label}
                                </button>
                              ))}
                            </div>
                          ) : (
                            <Segmented
                              label={label}
                              value={value}
                              options={choices}
                              onChange={choose}
                            />
                          )}
                          {exact ? (
                            <div className="mt-3">
                              <ExactGrams
                                key={`${share} ${l.include}`}
                                grams={g}
                                onChange={(v) => setLine(i, { include: true, grams: v / share })}
                              />
                              {!hide && (
                                <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
                                  {l.food.source === 'ai'
                                    ? t('AI-estimated calories')
                                    : t('Calories from nutrition database')}
                                  {n &&
                                    t(' · protein {v1} g · carbs {v2} g · fat {v3} g', {
                                      v1: fmt1(n.proteinG),
                                      v2: fmt1(n.carbsG),
                                      v3: fmt1(n.fatG),
                                    })}
                                </p>
                              )}
                            </div>
                          ) : (
                            <div className="mt-1 flex flex-wrap justify-between gap-x-4">
                              <button
                                type="button"
                                onClick={() => setExact(true)}
                                className="press min-h-11 text-[0.9375rem] font-medium text-emerald-strong dark:text-emerald"
                              >
                                {t('Enter exact grams')}
                              </button>
                              {l.include && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setLine(i, { include: false });
                                    setEditing(null);
                                  }}
                                  className="press min-h-11 text-[0.9375rem] font-medium text-slate-600 dark:text-slate-300"
                                >
                                  {t("Didn't eat this")}
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                      {l.include && !valid(l) && (
                        <p className="pb-3 text-sm text-[#c4001a] dark:text-[#ff7b74]">
                          {t('Must be 1 to 5000 g')}
                        </p>
                      )}
                    </li>
                  );
                })}
                <MissingFood
                  hide={hide}
                  find={(query) =>
                    findMissing(
                      query,
                      lines.map((l) => l.food),
                    )
                  }
                  onAdd={(food) => {
                    const portion = servingPortion(food);
                    const grams = portion.per * portion.count;
                    setLines((x) => [...x, { food, portion, grams, include: true }]);
                  }}
                />
              </ul>
              {!hide && (
                <dl className="grid grid-cols-3 gap-2 text-center">
                  {(
                    [
                      [t('Protein'), total.proteinG, 'bg-protein'],
                      [t('Carbs'), total.carbsG, 'bg-carbs'],
                      [t('Fat'), total.fatG, 'bg-fat'],
                    ] as const
                  ).map(([name, grams, color]) => (
                    <div key={name}>
                      <dt className="flex items-center justify-center gap-1.5 text-sm text-slate-500 dark:text-slate-400">
                        <span aria-hidden="true" className={`size-2 rounded-full ${color}`} />
                        {name}
                      </dt>
                      <dd className="text-[1.0625rem] font-semibold tabular-nums">
                        {fmtInt(grams)} g
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
              <section>
                <h2 className="mb-2 text-[1.0625rem] font-semibold">
                  {t('How much of the meal did you eat?')}
                </h2>
                <Segmented
                  label={t('How much of the meal did you eat?')}
                  value={String(share)}
                  options={[...SHARES, { value: '1', label: t('All of it') }]}
                  onChange={(v) => setShare(Number(v))}
                />
              </section>
              {again}
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {t('AI estimates can be off, mostly on portion size.')}
              </p>
            </>
          )}
        </div>
        {done?.result.isFood && (
          <div className="min-w-0 lg:sticky lg:bottom-4 lg:z-20 lg:col-span-12">
            <AddBar
              kcal={hide ? null : total.kcal}
              count={chosen.length}
              where={where}
              onAdd={() => onLog(chosen.map((l) => ({ food: l.food, grams: eaten(l) })))}
            />
          </div>
        )}
      </div>
    );
  }

  return (
    <>
      {search}
      <div className={hidden ? 'hidden' : 'space-y-4'}>
        <div className="grid grid-cols-3 gap-2.5">
          {signedIn ? (
            <button
              type="button"
              onClick={() => (consent ? setCamera(true) : setAsking((v) => !v))}
              className={wayClass}
            >
              {way('camera', t('Scan food'))}
            </button>
          ) : (
            <Link to="/login" className={wayClass}>
              {way('camera', t('Scan food'))}
            </Link>
          )}
          {!signedIn ? (
            <Link to="/login" className={wayClass}>
              {way('image', t('From album'))}
            </Link>
          ) : consent ? (
            fromAlbum(t('Choose from album'), wayClass, way('image', t('From album')))
          ) : (
            <button type="button" onClick={() => setAsking((v) => !v)} className={wayClass}>
              {way('image', t('From album'))}
            </button>
          )}
          <button type="button" onClick={onType} className={wayClass}>
            {way('pencil', t('Enter manually'))}
          </button>
        </div>
        {!signedIn && (
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {t('AI snaps are free but need an account (up to 50 a day).')}
          </p>
        )}

        {signedIn && !consent && (asking || waiting) && (
          <div className={`${cardClass} animate-pop space-y-3 text-sm leading-relaxed`}>
            <p>
              {t(
                "Photos are shrunk and sent to Google Gemini (or Cloudflare AI as a backup) for analysis. Photos are not kept, by our servers or in your food log, but Google's free service may use uploads to improve its products. Please keep faces and personal details out of the shot.",
              )}
            </p>
            <Check
              checked={false}
              onChange={(v) => {
                if (!v) return;
                try {
                  localStorage.setItem(AI_CONSENT_KEY, '1');
                } catch {
                  // private mode: ask again next time
                }
                setConsent(true);
              }}
            >
              {waiting
                ? t('I understand, analyse my photo')
                : t('I understand, start using AI snaps')}
            </Check>
          </div>
        )}
        {camera &&
          createPortal(
            <CameraScreen
              meal={meal}
              onClose={() => setCamera(false)}
              onManual={(m) => {
                onMeal(m);
                setCamera(false);
              }}
              onPhoto={(file, m, note, source) => {
                onMeal(m);
                setCamera(false);
                fromCamera.current = source === 'camera';
                setHint(note);
                void onFile(file, note.trim() || undefined);
              }}
            />,
            document.body,
          )}
      </div>
    </>
  );
}

const STAGES = tr([
  'Detecting food items...',
  'Identifying ingredients...',
  'Estimating portions...',
  'Calculating nutrition...',
]);
const STAGE_MS = 3500;
const SLOW_MS = 15_000;

/**
 * While the AI looks at a photo. It answers all at once, so the lines say what it works
 * through, in order, and stay on the last one: no percentage, no time, no tick marks.
 */
function Waiting({ onCancel, onManual }: { onCancel: () => void; onManual: () => void }) {
  const [stage, setStage] = useState(0);
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const turn = setInterval(() => setStage((n) => Math.min(STAGES.length - 1, n + 1)), STAGE_MS);
    const late = setTimeout(() => setSlow(true), SLOW_MS);
    return () => {
      clearInterval(turn);
      clearTimeout(late);
    };
  }, []);
  return (
    <div className="space-y-6 text-center">
      <svg
        viewBox="0 0 48 48"
        className="mx-auto size-14 animate-spin [animation-duration:1.4s]"
        aria-hidden="true"
      >
        <circle cx="24" cy="24" r="20" fill="none" strokeWidth="4" className="stroke-mint" />
        <circle
          cx="24"
          cy="24"
          r="20"
          fill="none"
          strokeWidth="4"
          strokeLinecap="round"
          pathLength={100}
          strokeDasharray="28 100"
          className="stroke-emerald-500"
        />
      </svg>
      <div role="status">
        <h2 className="text-[1.375rem] leading-tight font-bold">
          {slow ? t('Taking a little longer than expected') : t('Identifying your food')}
        </h2>
        <p className="mx-auto mt-2 max-w-[36ch] text-balance text-slate-600 dark:text-slate-300">
          {slow
            ? t('Your photo is still being processed. Thanks for your patience.')
            : t('Our AI is identifying food and estimating its nutritional information.')}
        </p>
      </div>
      <p key={stage} className="animate-fade font-medium text-emerald-strong dark:text-emerald">
        {STAGES[stage]}
      </p>
      <div className="space-y-1.5">
        <Button variant="outline" className="w-full" onClick={onManual}>
          {t('Add Manually')}
        </Button>
        <button type="button" onClick={onCancel} className={textLinkClass}>
          {t('Cancel')}
        </button>
      </div>
    </div>
  );
}

function NutrientLine({ food, grams }: { food: Food; grams: number }) {
  const n = nutrientsFor(food.per100g, grams);
  return (
    <div className="border-t border-slate-200 pt-4 dark:border-white/10">
      <p className="flex items-baseline gap-1.5">
        <span className="num text-[2.5rem] leading-none font-semibold">{fmtInt(n.kcal)}</span>
        <span className="text-slate-500 dark:text-slate-400">{t('kcal')}</span>
      </p>
      <dl className="mt-3 grid grid-cols-3 gap-3">
        {(
          [
            [t('Protein'), n.proteinG, 'bg-protein'],
            [t('Carbs'), n.carbsG, 'bg-carbs'],
            [t('Fat'), n.fatG, 'bg-fat'],
          ] as const
        ).map(([name, value, color]) => (
          <div key={name}>
            <dt className="flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400">
              <span aria-hidden="true" className={`size-2 rounded-full ${color}`} />
              {name}
            </dt>
            <dd className="text-[1.0625rem] font-semibold tabular-nums">{fmt1(value)} g</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** The last row of the result: opens a search for what the photo does not show. */
function MissingFood({
  hide,
  find,
  onAdd,
}: {
  hide: boolean;
  find: (query: string) => Food[];
  onAdd: (food: Food) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const foods = open ? find(query) : [];
  const row = useRef<HTMLLIElement>(null);
  // Up to the top, so that the keyboard and the bar below leave room for what is found.
  useEffect(() => {
    if (!open) return;
    row.current?.querySelector('input')?.focus({ preventScroll: true });
    row.current?.scrollIntoView?.({ block: 'start', behavior: 'smooth' });
  }, [open]);
  return (
    <li ref={row} className="scroll-mt-18 lg:scroll-mt-28">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="press flex min-h-14 w-full items-center gap-3 text-left font-semibold text-emerald-strong dark:text-emerald"
      >
        <span className="flex">
          <Glyph name={open ? 'minus' : 'plus'} className="size-5" strokeWidth={2.2} />
        </span>
        {t('Add a missing food')}
      </button>
      {open && (
        <div className="animate-fade pb-2">
          <input
            type="search"
            aria-label={t('Search food')}
            placeholder={t('Search food, e.g. nasi lemak')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="block min-h-11 w-full rounded-xl bg-field px-3 text-base placeholder:text-slate-500 focus:ring-2 focus:ring-emerald-strong focus:outline-none dark:placeholder:text-slate-400 dark:focus:ring-emerald"
          />
          {query.trim() && foods.length === 0 && (
            <p className="py-4 text-center text-slate-600 dark:text-slate-300">
              {t('No matching foods.')}
            </p>
          )}
          <ul className="mt-1">
            {foods.map((f) => (
              <li key={f.id}>
                <button
                  type="button"
                  aria-label={t('Add {name}', { name: foodName(f) })}
                  onClick={() => {
                    onAdd(f);
                    setOpen(false);
                    setQuery('');
                  }}
                  className="press flex min-h-13 w-full items-center gap-3 py-1.5 text-left"
                >
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-2 leading-snug">{foodName(f)}</span>
                    <span className="block text-sm text-slate-500 tabular-nums dark:text-slate-400">
                      {servingText(f)}
                    </span>
                  </span>
                  {!hide && <RowKcal kcal={nutrientsFor(f.per100g, usualGrams(f)).kcal} />}
                  <Glyph
                    name="plus"
                    className="size-5 shrink-0 text-emerald-strong dark:text-emerald"
                    strokeWidth={2.2}
                  />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </li>
  );
}

/** Typed grams: the text stays as typed, even while it is empty. */
function ExactGrams({ grams, onChange }: { grams: number; onChange: (g: number) => void }) {
  const [text, setText] = useState(String(grams));
  const [last, setLast] = useState(grams);
  // The buttons beside it change the number too.
  if (grams !== last) {
    setLast(grams);
    if (Number(text) !== grams) setText(String(grams));
  }
  return (
    <label className="flex items-center justify-between gap-2">
      <span>{t('Exact amount')}</span>
      <span className="flex items-center gap-2">
        <input
          type="number"
          inputMode="decimal"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            onChange(Number(e.target.value));
          }}
          className="no-spin min-h-11 w-24 rounded-xl bg-field px-3 text-right text-base focus:ring-2 focus:ring-emerald-strong focus:outline-none dark:focus:ring-emerald"
        />
        g
      </span>
    </label>
  );
}

/** The round button that ticks a row. */
function Tick({ on, label, onClick }: { on: boolean; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={on}
      onClick={onClick}
      className="press -mr-1 flex size-11 shrink-0 items-center justify-center"
    >
      <span
        className={`flex size-9 items-center justify-center rounded-full transition-colors ${on ? 'bg-action text-white' : 'bg-mint text-emerald-strong dark:text-emerald'}`}
      >
        <Glyph name={on ? 'tick' : 'plus'} className="size-5" strokeWidth={2.2} />
      </span>
    </button>
  );
}

function FoodList({
  hide,
  foods,
  chosen,
  onPick,
  onToggle,
  portion,
}: {
  hide: boolean;
  foods: Food[];
  chosen: Chosen[];
  onPick: (f: Food) => void;
  onToggle: (f: Food) => void;
  /** Shown under a ticked food. */
  portion: (f: Food) => ReactNode;
}) {
  if (foods.length === 0)
    return (
      <p className="py-6 text-center text-slate-600 dark:text-slate-300">
        {t('No matching foods.')}
      </p>
    );
  return (
    <ul className={rowsClass}>
      {foods.map((f) => {
        const on = chosen.find((c) => c.food.id === f.id);
        return (
          <li key={f.id}>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onPick(f)}
                className="flex min-h-16 min-w-0 flex-1 items-center gap-3 py-2 text-left transition-opacity hover:opacity-70 active:opacity-40"
              >
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-2 leading-snug font-medium">{foodName(f)}</span>
                  <span className="block text-sm text-slate-500 tabular-nums dark:text-slate-400">
                    {on ? t('about {g} g', { g: fmtInt(gramsOf(on)) }) : servingText(f)}
                  </span>
                </span>
                {!hide && (
                  <RowKcal kcal={nutrientsFor(f.per100g, on ? gramsOf(on) : usualGrams(f)).kcal} />
                )}
              </button>
              <Tick
                on={!!on}
                label={t('Add {name}', { name: foodName(f) })}
                onClick={() => onToggle(f)}
              />
            </div>
            {on && portion(f)}
          </li>
        );
      })}
    </ul>
  );
}

/** Earlier meals, to log all of their foods again at once. */
function MealList({
  hide,
  meals,
  isOn,
  onToggle,
  portion,
}: {
  hide: boolean;
  meals: PastMeal[];
  isOn: (m: PastMeal) => boolean;
  onToggle: (m: PastMeal) => void;
  portion: (m: PastMeal) => ReactNode;
}) {
  return (
    <ul className={rowsClass}>
      {meals.map((m) => {
        const title = `${formatDay(m.date, localToday())} · ${m.label ? mealName(m.label) : MEAL_LABELS[m.meal]}`;
        const kcal = m.items.reduce((a, x) => a + nutrientsFor(x.food.per100g, x.grams).kcal, 0);
        return (
          <li key={m.key}>
            <div className="flex items-center gap-3">
              <div className="min-w-0 flex-1 py-2.5">
                <p className="line-clamp-2 leading-snug font-medium">
                  {m.items.map((x) => foodName(x.food)).join(t(', '))}
                </p>
                <p className="text-sm text-slate-500 dark:text-slate-400">{title}</p>
              </div>
              {!hide && <RowKcal kcal={kcal} />}
              <Tick
                on={isOn(m)}
                label={t('Add {name}', { name: title })}
                onClick={() => onToggle(m)}
              />
            </div>
            {isOn(m) && portion(m)}
          </li>
        );
      })}
    </ul>
  );
}

function CustomFoodForm({ onSave, onCancel }: { onSave: (f: Food) => void; onCancel: () => void }) {
  const [v, setV] = useState({ name: '', kcal: '', protein: '', carbs: '', fat: '', sodium: '' });
  const [tried, setTried] = useState(false);
  const per100g = {
    kcal: Number(v.kcal),
    proteinG: Number(v.protein),
    carbsG: Number(v.carbs),
    fatG: Number(v.fat),
    ...(v.sodium.trim() !== '' && { sodiumMg: Number(v.sodium) }),
  };
  const empty = [v.kcal, v.protein, v.carbs, v.fat].some((x) => x.trim() === '');
  const errors = validateCustomFood(v.name, per100g);
  const show = (e: CustomFoodError) => (tried && errors.includes(e) ? ERROR_TEXT[e] : null);
  const num = (k: keyof typeof v, label: string, unit: string, err?: string | null) => (
    <InputRow
      label={label}
      unit={unit}
      type="number"
      inputMode="decimal"
      step="0.1"
      placeholder={k === 'sodium' ? t('Optional') : '0'}
      value={v[k]}
      onChange={(e) => setV({ ...v, [k]: e.target.value })}
      error={err}
    />
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-[1.375rem] font-semibold">{t('New custom food')}</h2>
        <p className="text-xs text-slate-600 dark:text-slate-300">
          {t('Enter the "per 100 g" values from the nutrition label. Only you can see this food.')}
        </p>
      </div>
      <List>
        <InputRow
          label={t('Name')}
          placeholder={t('e.g. Gardenia bread')}
          value={v.name}
          onChange={(e) => setV({ ...v, name: e.target.value })}
          error={show('name')}
        />
      </List>
      <List title={t('Per 100 g')}>
        {num('kcal', t('Calories'), 'kcal', show('kcal'))}
        {num('protein', t('Protein'), 'g')}
        {num('carbs', t('Carbs'), 'g')}
        {num('fat', t('Fat'), 'g')}
        {num('sodium', t('Sodium'), 'mg', show('sodium'))}
      </List>
      {tried && (errors.includes('macro') || errors.includes('macroSum')) && (
        <p className="text-sm text-[#c4001a] dark:text-[#ff7b74]">
          {ERROR_TEXT[errors.includes('macro') ? 'macro' : 'macroSum']}
        </p>
      )}
      {tried && empty && (
        <p className="text-sm text-[#c4001a] dark:text-[#ff7b74]">
          {t('Please fill in calories, protein, carbs and fat.')}
        </p>
      )}
      <div className="flex gap-3">
        <Button variant="secondary" onClick={onCancel}>
          {t('Cancel')}
        </Button>
        <Button
          className="flex-1"
          onClick={() => {
            setTried(true);
            if (empty || errors.length > 0) return;
            onSave({
              id: `user-${crypto.randomUUID()}`,
              name: v.name.trim(),
              nameEn: v.name.trim(),
              aliases: [],
              per100g,
              source: 'user',
              sourceRef: 'User entry (food label)',
            });
          }}
        >
          {t('Save and choose')}
        </Button>
      </div>
    </div>
  );
}
