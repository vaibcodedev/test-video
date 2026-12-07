import type { Template } from "../types";
import { deck } from "./deck";
import { glass } from "./glass";
import { layers } from "./layers";
import { orbit } from "./orbit";
import { signal } from "./signal";
import { tunnel } from "./tunnel";

// Порядок — це номер шаблону: №1 layers … №6 signal (scripts/render.mjs приймає номер або id).
// Кожен шаблон × кожен проєкт стає композиціями «<проєкт>-<шаблон>» і «<проєкт>-<шаблон>-cover».
export const TEMPLATES: Template[] = [
  layers,
  glass,
  orbit,
  deck,
  tunnel,
  signal,
];
