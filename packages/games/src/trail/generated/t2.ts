// Made by `pnpm sheets` from docs/trilha/T2-*/CONFIGURACAO.yaml. Do not edit: change the YAML.
import type { StageSheet } from '../sheet';

export const T2_SHEET = {
  "stage": "T2",
  "parts": [
    {
      "id": "T2.1",
      "game": "find",
      "levels": [
        {
          "id": "T2.1.N1",
          "objective": "T2-O01",
          "competencies": [ "C06" ],
          "recipe": [ { "id": "G1", "count": 3 }, { "id": "G2", "count": 3 }, { "id": "G3", "count": 4 } ],
        },
      ],
    },
    {
      "id": "T2.2",
      "game": "find",
      "levels": [
        {
          "id": "T2.2.N1",
          "objective": "T2-O02",
          "competencies": [ "C06" ],
          "recipe": [ { "id": "D1", "count": 4 }, { "id": "D2", "count": 4 }, { "id": "D3", "count": 2 } ],
        },
      ],
    },
    {
      "id": "T2.3",
      "game": "find",
      "levels": [
        {
          "id": "T2.3.N1",
          "objective": "T2-O03",
          "competencies": [ "C06" ],
          "recipe": [ { "id": "L1", "count": 4 }, { "id": "L2", "count": 3 }, { "id": "L3", "count": 3 } ],
        },
        {
          "id": "T2.3.N2",
          "objective": "T2-O04",
          "competencies": [ "C06" ],
          "recipe": [ { "id": "L1", "count": 4 }, { "id": "L2", "count": 3 }, { "id": "L3", "count": 3 } ],
        },
        {
          "id": "T2.3.N3",
          "objective": "T2-O05",
          "competencies": [ "C06" ],
          "recipe": [ { "id": "L1", "count": 4 }, { "id": "L2", "count": 3 }, { "id": "L3", "count": 3 } ],
        },
      ],
    },
    {
      "id": "T2.4",
      "game": "lightning",
      "levels": [
        {
          "id": "T2.4.N1",
          "objective": "T2-O06",
          "competencies": [ "C06" ],
          "recipe": [
            { "id": "N1", "count": 6 },
            { "id": "N2", "count": 2 },
            { "id": "N3", "count": 2, "origin": "T2-O03" },
          ],
        },
        {
          "id": "T2.4.N2",
          "objective": "T2-O07",
          "competencies": [ "C06" ],
          "recipe": [
            { "id": "N1", "count": 6 },
            { "id": "N2", "count": 2 },
            { "id": "N3", "count": 2, "origin": "T2-O04" },
          ],
        },
        {
          "id": "T2.4.N3",
          "objective": "T2-O08",
          "competencies": [ "C06" ],
          "recipe": [
            { "id": "N1", "count": 6 },
            { "id": "N2", "count": 2 },
            { "id": "N3", "count": 2, "origin": "T2-O05" },
          ],
        },
      ],
    },
    {
      "id": "T2.5",
      "game": "lightning",
      "levels": [
        {
          "id": "T2.5.N1",
          "objective": "T2-O09",
          "competencies": [ "C06" ],
          "recipe": [ { "id": "V1", "count": 4 }, { "id": "V2", "count": 4 }, { "id": "V3", "count": 2 } ],
        },
        {
          "id": "T2.5.N2",
          "objective": "T2-O10",
          "competencies": [ "C06" ],
          "recipe": [ { "id": "V1", "count": 4 }, { "id": "V2", "count": 4 }, { "id": "V3", "count": 2 } ],
        },
        {
          "id": "T2.5.N3",
          "objective": "T2-O11",
          "competencies": [ "C06" ],
          "recipe": [
            { "id": "V4", "count": 4 },
            { "id": "V1", "count": 2 },
            { "id": "V2", "count": 1 },
            { "id": "V5", "count": 3 },
          ],
        },
      ],
    },
    {
      "id": "T2.6",
      "game": "find",
      "levels": [
        {
          "id": "T2.6.N1",
          "objective": "T2-O12",
          "competencies": [ "C07" ],
          "recipe": [ { "id": "R1", "count": 6 }, { "id": "R2", "count": 2 }, { "id": "R3", "count": 2 } ],
        },
        {
          "id": "T2.6.N2",
          "objective": "T2-O13",
          "competencies": [ "C07" ],
          "recipe": [ { "id": "R1", "count": 4 }, { "id": "R2", "count": 3 }, { "id": "R3", "count": 3 } ],
        },
      ],
    },
    {
      "id": "T2.7",
      "game": "listen",
      "levels": [
        {
          "id": "T2.7.N1",
          "objective": "T2-O14",
          "competencies": [ "C02" ],
          "recipe": [ { "id": "A1", "count": 6 }, { "id": "A2", "count": 4 } ],
        },
        {
          "id": "T2.7.N2",
          "objective": "T2-O15",
          "competencies": [ "C02" ],
          "recipe": [ { "id": "A1", "count": 6 }, { "id": "A3", "count": 4 } ],
        },
        {
          "id": "T2.7.N3",
          "objective": "T2-O16",
          "competencies": [ "C02" ],
          "recipe": [ { "id": "A4", "count": 4 }, { "id": "A1", "count": 4 }, { "id": "A5", "count": 2 } ],
        },
      ],
    },
    {
      "id": "T2.8",
      "game": "mixed",
      "finalRoundsToPass": 3,
      "levels": [
        {
          "id": "T2.8.N1",
          "objective": "T2-O17",
          "recipe": [
            { "id": "G1", "count": 1, "origin": "T2-O01" },
            { "id": "G3", "count": 1, "origin": "T2-O01" },
            { "id": "D1", "count": 1, "origin": "T2-O02" },
            { "id": "L1", "count": 1, "origin": "T2-O05" },
            { "id": "N1", "count": 1, "origin": "T2-O08" },
            { "id": "V1", "count": 1, "origin": "T2-O10" },
            { "id": "V4", "count": 1, "origin": "T2-O11" },
            { "id": "R1", "count": 1, "origin": "T2-O13" },
            { "id": "A1", "count": 1, "origin": "T2-O15" },
            { "id": "A2", "count": 1, "origin": "T2-O14" },
          ],
        },
        {
          "id": "T2.8.N2",
          "objective": "T2-O18",
          "recipe": [
            { "id": "G3", "count": 1, "origin": "T2-O01" },
            { "id": "D1", "count": 1, "origin": "T2-O02" },
            { "id": "L1", "count": 1, "origin": "T2-O05" },
            { "id": "N1", "count": 1, "origin": "T2-O08" },
            { "id": "V5", "count": 1, "origin": "T2-O11" },
            { "id": "R1", "count": 1, "origin": "T2-O13" },
            { "id": "R3", "count": 1, "origin": "T2-O13" },
            { "id": "A1", "count": 1, "origin": "T2-O16" },
            { "id": "A4", "count": 1, "origin": "T2-O16" },
            { "id": "A5", "count": 1, "origin": "T2-O16" },
          ],
        },
      ],
    },
  ],
  "families": {
    "G1": { "game": "find" },
    "G2": { "game": "lightning" },
    "G3": { "game": "find" },
    "D1": { "game": "find" },
    "D2": { "game": "find" },
    "D3": { "game": "lightning" },
    "L1": { "game": "find" },
    "L2": { "game": "find" },
    "L3": { "game": "find" },
    "N1": { "game": "lightning" },
    "N2": { "game": "lightning" },
    "N3": { "game": "find" },
    "V1": { "game": "lightning" },
    "V2": { "game": "lightning" },
    "V3": { "game": "lightning" },
    "V4": { "game": "lightning" },
    "V5": { "game": "sequence" },
    "R1": { "game": "find" },
    "R2": { "game": "lightning" },
    "R3": { "game": "find" },
    "A1": { "game": "listen" },
    "A2": { "game": "listen" },
    "A3": { "game": "listen" },
    "A4": { "game": "sequence" },
    "A5": { "game": "listen" },
  },
} as const satisfies StageSheet;
