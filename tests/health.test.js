// ANO-03 : /api/health ne lit que les tables de PULSE, jamais celles du simulateur
// d'authentification (ACC-AUTH-10, condition bloquante).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkHealth, PULSE_HEALTH_TABLE } from '../lib/health.js';

const SIMULATOR_TABLES = ['users', 'sessions', 'app_settings'];

function fakeDb({ count = 3, error = null, throws = false } = {}) {
  const read = [];
  return {
    read,
    from(table) {
      read.push(table);
      if (SIMULATOR_TABLES.includes(table)) throw new Error(`table du simulateur lue : ${table}`);
      return {
        select: async () => {
          if (throws) throw new Error('réseau');
          return { count, error };
        },
      };
    },
  };
}

test('ANO-03 : seule la table challenges de PULSE est lue', async () => {
  const db = fakeDb();
  const res = await checkHealth(db);
  assert.equal(res.status, 200);
  assert.deepEqual(db.read, [PULSE_HEALTH_TABLE]);
  assert.ok(!db.read.some((t) => SIMULATOR_TABLES.includes(t)));
});

test('base prête : 200 ok, réponse minimale', async () => {
  const res = await checkHealth(fakeDb());
  assert.deepEqual(res.body, { status: 'ok', database: 'up', data: 'seeded' });
});

test('base joignable mais sans données (seed non lancé) : 503 empty', async () => {
  const res = await checkHealth(fakeDb({ count: 0 }));
  assert.equal(res.status, 503);
  assert.deepEqual(res.body, { status: 'degraded', database: 'up', data: 'empty' });
});

test('erreur de requête, schéma absent ou exception : 503 down, sans détail', async () => {
  for (const db of [fakeDb({ error: { message: 'relation absente' } }), fakeDb({ throws: true })]) {
    const res = await checkHealth(db);
    assert.equal(res.status, 503);
    assert.deepEqual(res.body, { status: 'degraded', database: 'down' });
    assert.ok(!JSON.stringify(res.body).includes('relation'));
  }
});
