import { useState } from 'react';
import { Plus, Search, X } from 'lucide-react';
import { CATEGORIES, catKey } from '@/lib/games';
import { GAME_ENGINES, GAME_ORIENTATIONS, MAX_GAME_CATEGORIES, type GameDetailsForm } from '@/lib/game-details';
import { usePrefs } from '@/lib/i18n';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';

export function GameDetailsFields({ value, onChange, idPrefix }: { value: GameDetailsForm; onChange: (value: GameDetailsForm) => void; idPrefix: string }) {
  const { t } = usePrefs();
  const [categoryQuery, setCategoryQuery] = useState('');
  const set = <K extends keyof GameDetailsForm>(key: K, next: GameDetailsForm[K]) => onChange({ ...value, [key]: next });
  const term = categoryQuery.trim().toLowerCase();
  const categories = CATEGORIES.filter((category) => !term || t(catKey(category)).toLowerCase().includes(term) || category.includes(term));
  const toggleCategory = (category: string) => {
    if (value.categories.includes(category)) set('categories', value.categories.filter((item) => item !== category));
    else if (value.categories.length < MAX_GAME_CATEGORIES) set('categories', [...value.categories, category]);
  };

  return <div className="space-y-6 rounded-xl border p-4">
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="space-y-2">
        <Label htmlFor={`${idPrefix}-orientation`}>{t('gameOrientation')}</Label>
        <select id={`${idPrefix}-orientation`} value={value.orientation} onChange={(event) => set('orientation', event.target.value)} className="h-10 w-full rounded-md border bg-background px-3 text-sm">
          {GAME_ORIENTATIONS.map((orientation) => <option key={orientation} value={orientation}>{t(`orientation_${orientation}`)}</option>)}
        </select>
        <Label htmlFor={`${idPrefix}-update`}>{t('Update')}</Label>
        <Input id={`${idPrefix}-update`} placeholder="0.0.1" maxLength={80} value={value.update_version} onChange={(event) => set('update_version', event.target.value)} />
      </div>
      <div className="space-y-2">
        <Label htmlFor={`${idPrefix}-engine`}>{t('gameEngine')} *</Label>
        <select id={`${idPrefix}-engine`} required value={value.engine} onChange={(event) => set('engine', event.target.value)} className="h-10 w-full rounded-md border bg-background px-3 text-sm">
          <option value="" disabled>{t('selectGameEngine')}</option>
          {GAME_ENGINES.map((engine) => <option key={engine} value={engine}>{engine}</option>)}
        </select>
      </div>
    </div>

    <div className="grid gap-4 sm:grid-cols-2">
      <div className="space-y-2"><Label htmlFor={`${idPrefix}-play-store`}>Google Play (opcional)</Label><Input id={`${idPrefix}-play-store`} type="url" value={value.play_store_url} onChange={event => set('play_store_url', event.target.value)} placeholder="https://play.google.com/store/apps/details?id=…" /></div>
      <div className="space-y-2"><Label htmlFor={`${idPrefix}-app-store`}>App Store (opcional)</Label><Input id={`${idPrefix}-app-store`} type="url" value={value.app_store_url} onChange={event => set('app_store_url', event.target.value)} placeholder="https://apps.apple.com/…/id…" /></div>
      <p className="text-sm text-muted-foreground sm:col-span-2">Cada botão aparece na página do jogo apenas quando o seu link estiver preenchido.</p>
    </div>

    <fieldset className="space-y-3">
      <legend className="text-sm font-medium">{t('gameCategories')} * <span className="font-normal text-muted-foreground">({value.categories.length}/{MAX_GAME_CATEGORIES})</span></legend>
      {value.categories.length > 0 && <div className="flex flex-wrap gap-2">{value.categories.map((category) => <Button key={category} type="button" size="sm" variant="secondary" onClick={() => toggleCategory(category)} aria-label={`${t('removeCategory')} ${t(catKey(category))}`}>{t(catKey(category))}<X /></Button>)}</div>}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input aria-label={t('searchCategories')} placeholder={t('searchCategories')} value={categoryQuery} onChange={(event) => setCategoryQuery(event.target.value)} className="pl-9" />
      </div>
      <div className="grid max-h-56 grid-cols-1 gap-1 overflow-y-auto rounded-md border p-2 sm:grid-cols-2">
        {categories.map((category) => {
          const selected = value.categories.includes(category);
          return <label key={category} className="flex items-center gap-2 rounded px-2 py-1.5 text-sm hover:bg-accent">
            <input type="checkbox" checked={selected} disabled={!selected && value.categories.length >= MAX_GAME_CATEGORIES} onChange={() => toggleCategory(category)} />
            <span>{t(catKey(category))}</span>
          </label>;
        })}
        {!categories.length && <p className="p-2 text-sm text-muted-foreground">{t('noCategoriesFound')}</p>}
      </div>
    </fieldset>

    <div className="space-y-4">
      <h3 className="font-semibold">{t('gameInfo')}</h3>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2"><Label htmlFor={`${idPrefix}-developer`}>{t('developer')}</Label><Input id={`${idPrefix}-developer`} maxLength={120} value={value.developer} onChange={(event) => set('developer', event.target.value)} /></div>
        <div className="space-y-2"><Label htmlFor={`${idPrefix}-publisher`}>{t('publisher')}</Label><Input id={`${idPrefix}-publisher`} maxLength={120} value={value.publisher} onChange={(event) => set('publisher', event.target.value)} /></div>
        <div className="space-y-2"><Label htmlFor={`${idPrefix}-year`}>{t('releaseYear')}</Label><Input id={`${idPrefix}-year`} type="number" min={1970} max={2100} value={value.release_year} onChange={(event) => set('release_year', event.target.value)} /></div>
      </div>
      <div className="flex flex-wrap gap-5">
        <div className="flex items-center gap-2"><Switch id={`${idPrefix}-multiplayer`} checked={value.multiplayer} onCheckedChange={(checked) => set('multiplayer', checked)} /><Label htmlFor={`${idPrefix}-multiplayer`}>{t('multiplayer')}</Label></div>
        <div className="flex items-center gap-2"><Switch id={`${idPrefix}-mobile`} checked={value.mobile_support} onCheckedChange={(checked) => set('mobile_support', checked)} /><Label htmlFor={`${idPrefix}-mobile`}>{t('mobileSupport')}</Label></div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2"><Label htmlFor={`${idPrefix}-difficulty`}>{t('difficulty')}</Label><Input id={`${idPrefix}-difficulty`} maxLength={160} value={value.difficulty} onChange={(event) => set('difficulty', event.target.value)} /></div>
        <div className="space-y-2"><Label htmlFor={`${idPrefix}-modes`}>{t('gameModes')}</Label><Input id={`${idPrefix}-modes`} maxLength={300} value={value.game_modes} onChange={(event) => set('game_modes', event.target.value)} /></div>
      </div>
    </div>

    <div className="space-y-2"><Label htmlFor={`${idPrefix}-how`}>{t('howToPlay')}</Label><Textarea id={`${idPrefix}-how`} rows={4} maxLength={6000} value={value.how_to_play} onChange={(event) => set('how_to_play', event.target.value)} /></div>

    <fieldset className="space-y-3">
      <legend className="text-sm font-medium">{t('controls')}</legend>
      {value.controls.map((control, index) => <div key={index} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-end gap-2">
        <div className="space-y-1"><Label htmlFor={`${idPrefix}-control-${index}`}>{t('controlInput')}</Label><Input id={`${idPrefix}-control-${index}`} maxLength={120} placeholder="WASD / ← ↑ →" value={control.input} onChange={(event) => set('controls', value.controls.map((item, itemIndex) => itemIndex === index ? { ...item, input: event.target.value } : item))} /></div>
        <div className="space-y-1"><Label htmlFor={`${idPrefix}-action-${index}`}>{t('controlAction')}</Label><Input id={`${idPrefix}-action-${index}`} maxLength={240} value={control.action} onChange={(event) => set('controls', value.controls.map((item, itemIndex) => itemIndex === index ? { ...item, action: event.target.value } : item))} /></div>
        <Button type="button" size="icon" variant="ghost" onClick={() => set('controls', value.controls.filter((_, itemIndex) => itemIndex !== index))} aria-label={t('removeControl')}><X /></Button>
      </div>)}
      <Button type="button" variant="outline" size="sm" onClick={() => set('controls', [...value.controls, { input: '', action: '' }])}><Plus />{t('addControl')}</Button>
    </fieldset>

    <div className="space-y-2"><Label htmlFor={`${idPrefix}-tips`}>{t('proTips')}</Label><Textarea id={`${idPrefix}-tips`} rows={4} maxLength={6000} value={value.pro_tips} onChange={(event) => set('pro_tips', event.target.value)} /></div>
  </div>;
}
