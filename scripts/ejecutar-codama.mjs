// Alternativa para Windows: genera el cliente JS sin usar el CLI de Codama
// (el CLI falla al cargar codama.json con rutas de Windows).
import { readFile } from 'node:fs/promises';
import { createFromRoot } from 'codama';
import { rootNodeFromAnchor } from '@codama/nodes-from-anchor';
import * as renderers from '@codama/renderers-js';

const render = renderers.renderVisitor ?? renderers.default;
const idl = JSON.parse(await readFile('.aula/idl-codama.json', 'utf8'));
const codama = createFromRoot(rootNodeFromAnchor(idl));
codama.accept(render('clients/js'));
console.log('Cliente generado con Codama (sin CLI).');