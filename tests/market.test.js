import test from 'node:test';
import assert from 'node:assert/strict';
import {duration,candleData,catalog} from '../market.js';
test('interval parsing and unsupported interval',()=>{assert.equal(duration('15m'),900);assert.equal(duration('7m'),420);assert.equal(duration('12h'),43200);assert.equal(duration('0m'),0);assert.equal(duration('1s'),0)});
test('provider-required markets do not invent data without credentials',async()=>{const a=catalog.find(x=>x.symbol==='XAU/USD');await assert.rejects(candleData(a,'15m','',undefined),/authorized Twelve Data/);});
