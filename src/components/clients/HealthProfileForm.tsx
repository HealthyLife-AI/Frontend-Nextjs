"use client";

import { FormEvent, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Flame } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { TextField } from "@/components/ui/TextField";
import { Select } from "@/components/ui/Select";
import { TagInput } from "@/components/ui/TagInput";
import { Button } from "@/components/ui/Button";
import { addBodyCompositionReading, getHealthProfile, saveHealthProfile } from "@/lib/clients/api";
import { bmiNeedsReview, computeBmi } from "@/lib/clients/bmi";
import type { ActivityLevel, Gender } from "@/lib/clients/types";
import { intoView } from "@/lib/intoView";

const ACTIVITY_LEVELS: ActivityLevel[] = ["sedentary", "light", "moderate", "active", "very_active"];

const ACTIVITY_LABEL_KEYS: Record<ActivityLevel, string> = {
  sedentary: "activitySedentary",
  light: "activityLight",
  moderate: "activityModerate",
  active: "activityActive",
  very_active: "activityVeryActive",
};

export function HealthProfileForm({ subscriberId }: { subscriberId: string }) {
  const t = useTranslations("clients.healthProfile");
  const { authorizedFetch } = useAuth();

  const [loaded, setLoaded] = useState(false);
  const [weight, setWeight] = useState("");
  const [height, setHeight] = useState("");
  const [age, setAge] = useState("");
  const [gender, setGender] = useState<Gender>("female");
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>("sedentary");
  const [healthConditions, setHealthConditions] = useState<string[]>([]);
  const [unmappedConditions, setUnmappedConditions] = useState<string[]>([]);
  const [foodPreferences, setFoodPreferences] = useState<string[]>([]);
  const [surgeryHistory, setSurgeryHistory] = useState("");
  const [labNotes, setLabNotes] = useState("");
  const [nutritionistNotes, setNutritionistNotes] = useState("");

  const [bmi, setBmi] = useState("");
  const [bodyFatPercent, setBodyFatPercent] = useState("");
  const [muscleMassKg, setMuscleMassKg] = useState("");
  const [waterPercent, setWaterPercent] = useState("");
  const [waistCm, setWaistCm] = useState("");
  const [hipCm, setHipCm] = useState("");
  const [thighCm, setThighCm] = useState("");
  const [armCm, setArmCm] = useState("");

  const [dailyCalorieNeeds, setDailyCalorieNeeds] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    getHealthProfile(authorizedFetch, subscriberId).then((result) => {
      if (cancelled || !result.ok || !result.data) {
        setLoaded(true);
        return;
      }

      const profile = result.data;
      setWeight(String(profile.weight_kg));
      setHeight(String(profile.height_cm));
      setAge(String(profile.age));
      setGender(profile.gender);
      setActivityLevel(profile.activity_level);
      setHealthConditions(profile.health_conditions);
      setUnmappedConditions(profile.unmapped_conditions ?? profile.health_conditions);
      setFoodPreferences(profile.food_preferences);
      setSurgeryHistory(profile.surgery_history ?? "");
      setLabNotes(profile.lab_notes ?? "");
      setNutritionistNotes(profile.nutritionist_notes ?? "");
      setDailyCalorieNeeds(profile.daily_calorie_needs);
      setLoaded(true);
    });

    return () => {
      cancelled = true;
    };
  }, [authorizedFetch, subscriberId]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setFormError(null);
    setSavedMessage(null);
    setSubmitting(true);

    const profileResult = await saveHealthProfile(authorizedFetch, subscriberId, {
      weight_kg: Number(weight),
      height_cm: Number(height),
      age: Number(age),
      gender,
      activity_level: activityLevel,
      health_conditions: healthConditions,
      food_preferences: foodPreferences,
      surgery_history: surgeryHistory || null,
      lab_notes: labNotes || null,
      nutritionist_notes: nutritionistNotes || null,
    });

    if (!profileResult.ok) {
      setFormError(profileResult.error.message);
      setSubmitting(false);
      return;
    }

    // Body-composition fields are bundled into this same form (S2-12) but
    // belong to a separate history endpoint (FR-10: one row per visit,
    // never overwritten) — only log a reading if something was entered.
    const hasCompositionData = [bmi, bodyFatPercent, muscleMassKg, waterPercent, waistCm, hipCm, thighCm, armCm].some(
      (v) => v !== ""
    );

    if (hasCompositionData) {
      // Nutritionist-entered, so the backend stamps source: clinic-analyser
      // (BR-11/BR-13) — nothing to set here, the endpoint decides by who's calling.
      const reading = await addBodyCompositionReading(authorizedFetch, subscriberId, {
        recorded_at: new Date().toISOString().slice(0, 10),
        weight_kg: Number(weight),
        // Hers, not the computed figure: the form only suggests one.
        bmi: bmi ? Number(bmi) : null,
        body_fat_percent: bodyFatPercent ? Number(bodyFatPercent) : null,
        muscle_mass_kg: muscleMassKg ? Number(muscleMassKg) : null,
        water_percent: waterPercent ? Number(waterPercent) : null,
        waist_cm: waistCm ? Number(waistCm) : null,
        hip_cm: hipCm ? Number(hipCm) : null,
        thigh_cm: thighCm ? Number(thighCm) : null,
        arm_cm: armCm ? Number(armCm) : null,
      });

      if (!reading.ok) {
        setFormError(reading.error.message);
        setSubmitting(false);
        return;
      }
    }

    setDailyCalorieNeeds(profileResult.data.daily_calorie_needs);
    setSavedMessage(t("saved"));
    setSubmitting(false);
  }

  if (!loaded) {
    return <div className="py-16 text-center text-sm text-ink-muted">…</div>;
  }

  // Offered beside the field, from what's typed in this form right now.
  const computedBmi = computeBmi(weight ? Number(weight) : null, height ? Number(height) : null);

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-8">
      <section className="flex flex-col gap-4">
        <h2 className="text-sm font-semibold text-ink">{t("sectionBody")}</h2>
        <div className="grid grid-cols-2 gap-4">
          <TextField
            label={t("weight")}
            type="number"
            step="0.1"
            min="1"
            max="500"
            required
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
          />
          <TextField
            label={t("height")}
            type="number"
            step="0.1"
            min="30"
            max="272"
            required
            value={height}
            onChange={(e) => setHeight(e.target.value)}
          />
          <TextField
            label={t("age")}
            type="number"
            min="1"
            max="120"
            required
            value={age}
            onChange={(e) => setAge(e.target.value)}
          />
          <Select label={t("gender")} value={gender} onChange={(e) => setGender(e.target.value as Gender)}>
            <option value="female">{t("genderFemale")}</option>
            <option value="male">{t("genderMale")}</option>
          </Select>
          <div className="col-span-2">
            <Select
              label={t("activityLevel")}
              value={activityLevel}
              onChange={(e) => setActivityLevel(e.target.value as ActivityLevel)}
            >
              {ACTIVITY_LEVELS.map((level) => (
                <option key={level} value={level}>
                  {t(ACTIVITY_LABEL_KEYS[level])}
                </option>
              ))}
            </Select>
          </div>
        </div>

        {dailyCalorieNeeds !== null && (
          <div className="flex items-center gap-3 rounded-field border border-primary/15 bg-primary/5 px-4 py-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-field bg-primary/10 text-primary">
              <Flame size={18} strokeWidth={1.75} />
            </div>
            <div>
              <p className="text-xs text-ink-muted">{t("dailyCalorieNeeds")}</p>
              <p className="text-lg font-semibold text-primary">{t("kcalPerDay", { value: dailyCalorieNeeds })}</p>
            </div>
          </div>
        )}
      </section>

      {/* Clinical batch 1, C5: conditions are recorded as structured items in the card below; the old free-text input is gone. Values not mapped yet stay visible. */}
      {unmappedConditions.length > 0 && (
        <section className="border-t border-divider pt-6">
          <h2 className="text-sm font-semibold text-ink">{t("sectionConditions")}</h2>
          <p className="mb-2 text-sm text-ink-muted">{t("conditionsStructuredHint")}</p>
          <ul className="flex flex-wrap gap-2">
            {unmappedConditions.map((c) => (
              <li key={c} className="rounded-full border border-border bg-canvas/60 px-3 py-1 text-sm text-ink">
                {c}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="border-t border-divider pt-6">
        <TagInput
          label={t("sectionPreferences")}
          value={foodPreferences}
          onChange={setFoodPreferences}
          hint={t("preferencesHint")}
          placeholder={t("tagPlaceholder")}
          addLabel={t("addTag")}
          removeLabel={(v) => t("removeTag", { value: v })}
        />
      </section>

      <section className="flex flex-col gap-4 rounded-panel border border-dashed border-border p-4">
        <div>
          <h2 className="text-sm font-semibold text-ink">{t("sectionComposition")}</h2>
          <p className="text-sm text-ink-muted">{t("compositionHint")}</p>
        </div>

        {/* A soft prompt to re-check, never a block: the analyser's figure may legitimately differ. */}
        {bmiNeedsReview(bmi ? Number(bmi) : null, computedBmi) && (
          <p role="status" className="rounded-field border border-status-attention/25 bg-status-attention-bg px-3.5 py-2.5 text-sm text-ink">
            {t("bmiReview", { value: computedBmi ?? 0 })}
          </p>
        )}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          <div className="flex flex-col gap-1.5">
            <TextField
              label={t("bmi")}
              type="number"
              step="0.1"
              min="10"
              max="80"
              placeholder={computedBmi !== null ? String(computedBmi) : undefined}
              value={bmi}
              onChange={(e) => setBmi(e.target.value)}
            />
            {computedBmi !== null && (
              <button
                type="button"
                onClick={() => setBmi(String(computedBmi))}
                className="self-start text-xs font-semibold text-primary hover:underline"
              >
                {t("bmiUseComputed", { value: computedBmi })}
              </button>
            )}
          </div>
          <TextField
            label={t("bodyFatPercent")}
            type="number"
            step="0.1"
            min="0"
            max="100"
            value={bodyFatPercent}
            onChange={(e) => setBodyFatPercent(e.target.value)}
          />
          <TextField
            label={t("muscleMassKg")}
            type="number"
            step="0.1"
            min="0"
            max="500"
            value={muscleMassKg}
            onChange={(e) => setMuscleMassKg(e.target.value)}
          />
          <TextField
            label={t("waterPercent")}
            type="number"
            step="0.1"
            min="0"
            max="100"
            value={waterPercent}
            onChange={(e) => setWaterPercent(e.target.value)}
          />
          <TextField
            label={t("waistCm")}
            type="number"
            step="0.1"
            min="0"
            max="300"
            value={waistCm}
            onChange={(e) => setWaistCm(e.target.value)}
          />
          {/*
            S4-16: the same three circumferences a remote client can
            self-report (FR-29). The nutritionist-side endpoint stamps
            source: clinic-analyser regardless of who measured — see BR-13.
          */}
          <TextField
            label={t("hipCm")}
            type="number"
            step="0.1"
            min="0"
            max="300"
            value={hipCm}
            onChange={(e) => setHipCm(e.target.value)}
          />
          <TextField
            label={t("thighCm")}
            type="number"
            step="0.1"
            min="0"
            max="200"
            value={thighCm}
            onChange={(e) => setThighCm(e.target.value)}
          />
          <TextField
            label={t("armCm")}
            type="number"
            step="0.1"
            min="0"
            max="150"
            value={armCm}
            onChange={(e) => setArmCm(e.target.value)}
          />
        </div>
      </section>

      <section className="flex flex-col gap-4 border-t border-divider pt-6">
        <h2 className="text-sm font-semibold text-ink">{t("sectionNotes")}</h2>
        <TextArea label={t("surgeryHistory")} value={surgeryHistory} onChange={setSurgeryHistory} />
        <TextArea label={t("labNotes")} value={labNotes} onChange={setLabNotes} />
        <TextArea label={t("nutritionistNotes")} value={nutritionistNotes} onChange={setNutritionistNotes} />
      </section>

      {formError && (
        <p ref={intoView} role="alert" className="rounded-field bg-status-late-bg px-3.5 py-2.5 text-sm text-status-late">
          {formError}
        </p>
      )}

      {savedMessage && (
        <p role="status" className="rounded-field bg-status-on-track-bg px-3.5 py-2.5 text-sm text-status-on-track">
          {savedMessage}
        </p>
      )}

      <Button type="submit" isLoading={submitting} className="w-full">
        {submitting ? t("submitting") : t("submit")}
      </Button>
    </form>
  );
}

function TextArea({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-sm font-medium text-ink">{label}</label>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={3}
        className="w-full rounded-field border border-border bg-card px-3.5 py-2.5 text-sm text-ink outline-none transition-all hover:border-ink-muted/40 focus:border-primary focus:ring-4 focus:ring-primary/10"
      />
    </div>
  );
}
