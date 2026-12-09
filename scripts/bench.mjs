#!/usr/bin/env node

import { readFileSync } from "node:fs"
import { performance } from "node:perf_hooks"

import { modelTableOf, parseRemoteCatalog } from "../src/models.mjs"
import { buildUsage } from "../src/usage.mjs"

const capture = JSON.parse(
  readFileSync(new URL("../docs/reverse/xiaoyiwork/captures/models-20261209.json", import.meta.url), "utf8"),
)
const ledger = JSON.parse(
  readFileSync(new URL("../docs/reverse/xiaoyiwork/captures/ledger-20261209.json", import.meta.url), "utf8"),
)

const ledgerRecords = (ledger?.detail?.records ?? []).map((record) => ({
  ...record,
  change: Number(String(record.change ?? "").replace(/,/g, "")),
}))

const measure = (label, rounds, task) => {
  for (let index = 0; index < 200; index += 1) task()
  const started = performance.now()
  for (let index = 0; index < rounds; index += 1) task()
  const perCall = (performance.now() - started) / rounds
  console.log(`${label}\t${perCall.toFixed(4)} ms/call\t${rounds} rounds`)
}

measure("catalog parse + table build", 20000, () => modelTableOf(parseRemoteCatalog(capture)))
measure("usage build", 20000, () =>
  buildUsage({ points: 0, membershipName: "小艺体验版" }, { ledger: ledgerRecords }),
)
