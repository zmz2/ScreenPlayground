// Called by check_predicates.py. Use the same evaluator as a browser rollout.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { evaluateFinalCheck } from '../fake-apps/src/shared/evaluation/finalCheckEvaluator.mjs'

let accepted = 0, rejected = 0, groups = 0
for (const [id, spec, storeKey, stores, target] of JSON.parse(readFileSync(0, 'utf8'))) {
  const verdict = evaluateFinalCheck(spec, { storeKey, stores })
  assert.equal(verdict.ok, true, id + ' ' + verdict.reason)
  assert.equal(verdict.passed, target === null, id)
  if (target === null) {
    accepted++
  } else {
    rejected++
    if (spec.type === 'field_and') {
      assert.equal(verdict.children.length, spec.conditions.length, id)
      verdict.children.forEach((child, i) => assert.equal(child.passed, i !== target, id))
      groups++
    }
  }
}
assert.deepEqual([accepted, rejected, groups], [521, 761, 443])
console.log(accepted, 'positive fixtures passed,', rejected, 'mutations rejected.')
console.log(groups, 'AND checks kept all non-target conjuncts true.')
