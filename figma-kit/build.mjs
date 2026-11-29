import { readFileSync, writeFileSync } from 'node:fs';

const root = new URL('.', import.meta.url);
const journey = JSON.parse(readFileSync(new URL('journey.json', root), 'utf8'));
const template = readFileSync(new URL('code.template.js', root), 'utf8');

const screenIds = new Set();
for (const screen of journey.screens) {
  if (screenIds.has(screen.id)) throw new Error(`Identifiant d'écran dupliqué : ${screen.id}`);
  screenIds.add(screen.id);
}

for (const stage of journey.stages) {
  for (const id of stage.screens) {
    if (!screenIds.has(id)) throw new Error(`Étape ${stage.id} : écran inconnu ${id}`);
  }
}

for (const flow of journey.flows) {
  if (!screenIds.has(flow.from)) throw new Error(`Flux : écran source inconnu ${flow.from}`);
  if (!screenIds.has(flow.to)) throw new Error(`Flux : écran cible inconnu ${flow.to}`);
}

const knownScreens = new Set(journey.screens.map(screen => screen.id));
const stageScreens = new Set(journey.stages.flatMap(stage => stage.screens));
for (const id of stageScreens) {
  if (!knownScreens.has(id)) throw new Error(`Écran hors étape : ${id}`);
}
for (const id of screenIds) {
  if (!stageScreens.has(id)) throw new Error(`Écran sans étape : ${id}`);
}

const marker = '__JOURNEY__';
if (!template.includes(marker)) throw new Error('Le template ne contient pas le marqueur __JOURNEY__.');
const code = template.replace(marker, JSON.stringify(journey, null, 2));
writeFileSync(new URL('code.js', root), code);

const statusLabel = {
  live: 'En place',
  variant: 'Variante',
  unwired: 'Non branché',
  overlay: 'Overlay',
  role: 'Rôle coach',
  program: 'Programme'
};

const stageLabel = new Map(journey.stages.map(stage => [stage.id, stage.label]));
const screenLabel = new Map(journey.screens.map(screen => [screen.id, screen.title]));

const inventory = [
  '# EVOL — Inventaire du parcours utilisateur',
  '',
  `Version ${journey.meta.version} · ${journey.screens.length} écrans · ${journey.stages.length} étapes · ${journey.flows.length} transitions.`,
  '',
  '> Fichier généré par `node figma-kit/build.mjs` depuis `journey.json`.',
  '',
  '## Étapes',
  '',
  '| Étape | Écrans | Intention |',
  '| --- | --- | --- |',
  ...journey.stages.map(stage => `| ${stage.label} | ${stage.screens.map(id => screenLabel.get(id)).join(' · ')} | ${stage.description} |`),
  '',
  '## Écrans',
  '',
  '| Écran | Étape | Statut | Route / déclencheur | Objectif | Actions |',
  '| --- | --- | --- | --- | --- | --- |',
  ...journey.screens.map(screen => `| **${screen.title}** | ${stageLabel.get(screen.stage)} | ${statusLabel[screen.status] || screen.status} | \`${screen.route}\` | ${screen.summary} | ${screen.actions.join(' · ')} |`),
  '',
  '## Transitions',
  '',
  '| Depuis | Action | Vers | Type |',
  '| --- | --- | --- | --- |',
  ...journey.flows.map(flow => `| ${screenLabel.get(flow.from)} | ${flow.label} | ${screenLabel.get(flow.to)} | ${flow.kind} |`),
  '',
  '## Points de vigilance',
  '',
  ...journey.meta.notes.map(note => `- ${note}`),
  '',
  '## Navigation',
  '',
  ...Object.entries(journey.navigation).map(([id, items]) => `- **${id}** : ${items.map(item => item.label).join(' · ')}`),
  ''
].join('\n');

writeFileSync(new URL('INVENTAIRE.md', root), inventory);

console.log(`OK · ${journey.screens.length} écrans · ${journey.flows.length} transitions`);
console.log(`code.js       ${(code.length / 1024).toFixed(1)} ko`);
console.log('INVENTAIRE.md généré');
