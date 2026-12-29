// Made by `pnpm sheets` from docs/trilha/T4-*/CONFIGURACAO.yaml. Do not edit: change the YAML.
import type { StageSheet } from '../sheet';

export const T4_SHEET = {
  "stage": "T4",
  "parts": [
    {
      "id": "T4.1",
      "levels": [
        {
          "id": "T4.1.N1",
          "objective": "T4-O01",
          "competencies": [ "C08", "C06" ],
          "recipe": [
            { "id": "NOM", "count": 4 },
            { "id": "REF", "count": 2 },
            { "id": "CLV", "count": 2 },
            { "id": "VIZ", "count": 2 },
          ],
        },
      ],
    },
    {
      "id": "T4.2",
      "levels": [
        {
          "id": "T4.2.N1",
          "objective": "T4-O02",
          "competencies": [ "C08", "C06" ],
          "recipe": [ { "id": "NOM", "count": 4 }, { "id": "VIZ", "count": 3 }, { "id": "ERR", "count": 3 } ],
        },
        {
          "id": "T4.2.N2",
          "objective": "T4-O03",
          "competencies": [ "C08", "C02", "C06" ],
          "recipe": [
            { "id": "NOM", "count": 4 },
            { "id": "REL", "count": 2 },
            { "id": "SEQ-N", "count": 2 },
            { "id": "ERR", "count": 2 },
          ],
        },
      ],
    },
    {
      "id": "T4.3",
      "levels": [
        {
          "id": "T4.3.N1",
          "objective": "T4-O04",
          "competencies": [ "C08", "C06" ],
          "recipe": [ { "id": "NOM", "count": 4 }, { "id": "SUP", "count": 3 }, { "id": "ERR", "count": 3 } ],
        },
      ],
    },
    {
      "id": "T4.4",
      "levels": [
        {
          "id": "T4.4.N1",
          "objective": "T4-O05",
          "competencies": [ "C08", "C06" ],
          "recipe": [ { "id": "NOM", "count": 4 }, { "id": "SUP", "count": 3 }, { "id": "ERR", "count": 3 } ],
        },
      ],
    },
    {
      "id": "T4.5",
      "levels": [
        {
          "id": "T4.5.N1",
          "objective": "T4-O06",
          "competencies": [ "C08", "C06" ],
          "recipe": [
            { "id": "PAR-N", "count": 4 },
            { "id": "NOM", "count": 4 },
            { "id": "CLV", "count": 2 },
          ],
        },
        {
          "id": "T4.5.N2",
          "objective": "T4-O07",
          "competencies": [ "C07", "C08" ],
          "recipe": [
            { "id": "PAR-H", "count": 4 },
            { "id": "EQ", "count": 3 },
            { "id": "CMP-H", "count": 3 },
          ],
        },
      ],
    },
    {
      "id": "T4.6",
      "levels": [
        {
          "id": "T4.6.N1",
          "objective": "T4-O08",
          "competencies": [ "C09", "C08", "C07" ],
          "recipe": [ { "id": "PN", "count": 4 }, { "id": "KP", "count": 3 }, { "id": "PV", "count": 3 } ],
        },
        {
          "id": "T4.6.N2",
          "objective": "T4-O09",
          "competencies": [ "C09", "C08", "C07" ],
          "recipe": [ { "id": "PNR", "count": 3 }, { "id": "KP", "count": 3 }, { "id": "TRA", "count": 4 } ],
        },
      ],
    },
    {
      "id": "T4.7",
      "levels": [
        {
          "id": "T4.7.N1",
          "objective": "T4-O10",
          "competencies": [ "C08", "C07", "C06", "C02" ],
          "recipe": [
            { "id": "LOC", "count": 5 },
            { "id": "CMP-I", "count": 2 },
            { "id": "SEQ", "count": 3 },
          ],
        },
        {
          "id": "T4.7.N2",
          "objective": "T4-O11",
          "competencies": [ "C08", "C07", "C06", "C02" ],
          "recipe": [
            { "id": "LOC", "count": 4 },
            { "id": "CMP-I", "count": 3 },
            { "id": "SEQ", "count": 3 },
          ],
        },
      ],
    },
    {
      "id": "T4.8",
      "levels": [
        {
          "id": "T4.8.N1",
          "objective": "T4-O12",
          "competencies": [ "C01", "C02", "C08", "C07" ],
          "recipe": [ { "id": "AP", "count": 4 }, { "id": "PA", "count": 3 }, { "id": "AR", "count": 3 } ],
        },
      ],
    },
    {
      "id": "T4.9",
      "finalRoundsToPass": 3,
      "levels": [
        {
          "id": "T4.9.N1",
          "objective": "T4-O13",
          "recipe": [
            { "id": "CLV", "count": 1, "origin": "T4-O01" },
            { "id": "NOM", "count": 1, "origin": "T4-O02" },
            { "id": "SEQ-N", "count": 1, "origin": "T4-O03" },
            { "id": "SUP", "count": 1, "origin": "T4-O04" },
            { "id": "NOM", "count": 1, "origin": "T4-O05" },
            { "id": "EQ", "count": 1, "origin": "T4-O07" },
            { "id": "KP", "count": 1, "origin": "T4-O08" },
            { "id": "LOC", "count": 1, "origin": "T4-O10" },
            { "id": "AP", "count": 1, "origin": "T4-O12" },
            { "id": "PA", "count": 1, "origin": "T4-O12" },
          ],
        },
        {
          "id": "T4.9.N2",
          "objective": "T4-O14",
          "recipe": [
            { "id": "REF", "count": 1, "origin": "T4-O01" },
            { "id": "ERR", "count": 1, "origin": "T4-O03" },
            { "id": "NOM", "count": 1, "origin": "T4-O04" },
            { "id": "SUP", "count": 1, "origin": "T4-O05" },
            { "id": "PAR-N", "count": 1, "origin": "T4-O06" },
            { "id": "EQ", "count": 1, "origin": "T4-O07" },
            { "id": "TRA", "count": 1, "origin": "T4-O09" },
            { "id": "SEQ", "count": 1, "origin": "T4-O11" },
            { "id": "AP", "count": 1, "origin": "T4-O12" },
            { "id": "AR", "count": 1, "origin": "T4-O12" },
          ],
        },
      ],
    },
  ],
  "families": {
    "NOM": { "game": "lightning" },
    "REF": { "game": "lightning" },
    "CLV": { "game": "lightning" },
    "VIZ": { "game": "lightning" },
    "ERR": { "game": "spot" },
    "REL": { "game": "lightning" },
    "SEQ-N": { "game": "sequence" },
    "SUP": { "game": "lightning" },
    "PAR-N": { "game": "pairs" },
    "PAR-H": { "game": "pairs" },
    "EQ": { "game": "lightning" },
    "CMP-H": { "game": "lightning" },
    "PN": { "game": "place" },
    "KP": { "game": "place" },
    "PV": { "game": "place" },
    "PNR": { "game": "place" },
    "TRA": { "game": "place" },
    "LOC": { "game": "find" },
    "CMP-I": { "game": "find" },
    "SEQ": { "game": "sequence" },
    "AP": { "game": "listen" },
    "PA": { "game": "listen" },
    "AR": { "game": "listen" },
  },
} as const satisfies StageSheet;
