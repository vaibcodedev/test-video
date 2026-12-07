import type { VideoProject } from "../engine/types";
import { demoBot } from "./demo-bot/project";
import { ionovStore } from "./ionov-store/project";

// Кожен проєкт звідси стає окремою композицією; scripts/new-project.mjs дописує сюди нові.
export const PROJECTS: VideoProject[] = [ionovStore, demoBot];
