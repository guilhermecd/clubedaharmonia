// Made by `pnpm sheets` from docs/trilha/T3-*/CONFIGURACAO.yaml. Do not edit: change the YAML.
import type { StageSheet } from '../sheet';

export const T3_SHEET = {
  "stage": "T3",
  "parts": [
    {
      "id": "T3.1",
      "levels": [
        {
          "id": "T3.1.N1",
          "objective": "T3-O01",
          "recipe": [ { "id": "LS", "count": 4 }, { "id": "LI", "count": 4 }, { "id": "PS", "count": 2 } ],
        },
        {
          "id": "T3.1.N2",
          "objective": "T3-O02",
          "recipe": [ { "id": "ES", "count": 4 }, { "id": "LM", "count": 4 }, { "id": "PS", "count": 2 } ],
        },
      ],
    },
    {
      "id": "T3.2",
      "levels": [
        {
          "id": "T3.2.N1",
          "objective": "T3-O03",
          "recipe": [ { "id": "CP", "count": 4 }, { "id": "CT", "count": 3 }, { "id": "DR", "count": 3 } ],
        },
        {
          "id": "T3.2.N2",
          "objective": "T3-O04",
          "recipe": [ { "id": "CI", "count": 4 }, { "id": "TR", "count": 3 }, { "id": "CT", "count": 3 } ],
        },
      ],
    },
    {
      "id": "T3.3",
      "levels": [
        {
          "id": "T3.3.N1",
          "objective": "T3-O05",
          "recipe": [ { "id": "NM", "count": 4 }, { "id": "SG", "count": 3 }, { "id": "VZ", "count": 3 } ],
        },
      ],
    },
    {
      "id": "T3.4",
      "levels": [
        {
          "id": "T3.4.N1",
          "objective": "T3-O06",
          "recipe": [ { "id": "NM", "count": 6 }, { "id": "SP", "count": 2 }, { "id": "PN", "count": 2 } ],
        },
        {
          "id": "T3.4.N2",
          "objective": "T3-O07",
          "recipe": [ { "id": "NM", "count": 6 }, { "id": "SN", "count": 2 }, { "id": "PN", "count": 2 } ],
        },
      ],
    },
    {
      "id": "T3.5",
      "levels": [
        {
          "id": "T3.5.N1",
          "objective": "T3-O08",
          "recipe": [ { "id": "NM", "count": 5 }, { "id": "CP", "count": 2 }, { "id": "PN", "count": 3 } ],
        },
        {
          "id": "T3.5.N2",
          "objective": "T3-O09",
          "recipe": [ { "id": "NM", "count": 5 }, { "id": "RG", "count": 2 }, { "id": "PN", "count": 3 } ],
        },
      ],
    },
    {
      "id": "T3.6",
      "levels": [
        {
          "id": "T3.6.N1",
          "objective": "T3-O10",
          "recipe": [ { "id": "TK", "count": 6 }, { "id": "TG", "count": 2 }, { "id": "TA", "count": 2 } ],
        },
        {
          "id": "T3.6.N2",
          "objective": "T3-O11",
          "recipe": [ { "id": "TK", "count": 4 }, { "id": "TC", "count": 3 }, { "id": "KP", "count": 3 } ],
        },
        {
          "id": "T3.6.N3",
          "objective": "T3-O12",
          "recipe": [ { "id": "TK", "count": 5 }, { "id": "TC", "count": 2 }, { "id": "SK", "count": 3 } ],
        },
      ],
    },
    {
      "id": "T3.7",
      "levels": [
        {
          "id": "T3.7.N1",
          "objective": "T3-O13",
          "recipe": [ { "id": "AM", "count": 6 }, { "id": "AF", "count": 4 } ],
        },
        {
          "id": "T3.7.N2",
          "objective": "T3-O14",
          "recipe": [ { "id": "AX", "count": 6 }, { "id": "AR", "count": 4 } ],
        },
      ],
    },
    {
      "id": "T3.8",
      "finalRoundsToPass": 3,
      "levels": [
        {
          "id": "T3.8.N1",
          "objective": "T3-O15",
          "recipe": [
            { "id": "LS", "count": 1, "origin": "T3-O01" },
            { "id": "CP", "count": 1, "origin": "T3-O03" },
            { "id": "SG", "count": 1, "origin": "T3-O05" },
            { "id": "NM", "count": 1, "origin": "T3-O06" },
            { "id": "PN", "count": 1, "origin": "T3-O06" },
            { "id": "PN", "count": 1, "origin": "T3-O08" },
            { "id": "RG", "count": 1, "origin": "T3-O09" },
            { "id": "TK", "count": 1, "origin": "T3-O10" },
            { "id": "AM", "count": 1, "origin": "T3-O13" },
            { "id": "AR", "count": 1, "origin": "T3-O14" },
          ],
        },
        {
          "id": "T3.8.N2",
          "objective": "T3-O16",
          "recipe": [
            { "id": "LM", "count": 1, "origin": "T3-O02" },
            { "id": "TR", "count": 1, "origin": "T3-O04" },
            { "id": "VZ", "count": 1, "origin": "T3-O05" },
            { "id": "SN", "count": 1, "origin": "T3-O07" },
            { "id": "PN", "count": 1, "origin": "T3-O09" },
            { "id": "RG", "count": 1, "origin": "T3-O09" },
            { "id": "TK", "count": 1, "origin": "T3-O11" },
            { "id": "SK", "count": 1, "origin": "T3-O12" },
            { "id": "AF", "count": 1, "origin": "T3-O13" },
            { "id": "AX", "count": 1, "origin": "T3-O14" },
          ],
        },
      ],
    },
  ],
  "families": {
    "LS": { "game": "lightning", "competencies": [ "C08" ] },
    "LI": { "game": "lightning", "competencies": [ "C08" ] },
    "ES": { "game": "lightning", "competencies": [ "C08" ] },
    "LM": { "game": "lightning", "competencies": [ "C08" ] },
    "PS": { "game": "lightning", "competencies": [ "C08" ] },
    "CP": { "game": "lightning", "competencies": [ "C08", "C01" ] },
    "CT": { "game": "lightning", "competencies": [ "C08", "C01" ] },
    "DR": { "game": "lightning", "competencies": [ "C08", "C02" ] },
    "CI": { "game": "lightning", "competencies": [ "C08", "C01" ] },
    "TR": { "game": "lightning", "competencies": [ "C08", "C02" ] },
    "NM": { "game": "lightning", "competencies": [ "C08", "C06" ] },
    "SG": { "game": "lightning", "competencies": [ "C08" ] },
    "VZ": { "game": "lightning", "competencies": [ "C08", "C06" ] },
    "SP": { "game": "lightning", "competencies": [ "C08", "C06" ] },
    "PN": { "game": "place", "competencies": [ "C09" ] },
    "SN": { "game": "sequence", "competencies": [ "C08", "C06", "C02" ] },
    "RG": { "game": "lightning", "competencies": [ "C08", "C07" ] },
    "TK": { "game": "find", "competencies": [ "C08", "C07" ] },
    "TG": { "game": "find", "competencies": [ "C08", "C07" ] },
    "TA": { "game": "find", "competencies": [ "C08", "C07" ] },
    "TC": { "game": "find", "competencies": [ "C08", "C07" ] },
    "KP": { "game": "place", "competencies": [ "C09", "C07" ] },
    "SK": { "game": "sequence", "competencies": [ "C08", "C07", "C02" ] },
    "AM": { "game": "listen", "competencies": [ "C08", "C02" ] },
    "AF": { "game": "listen", "competencies": [ "C08", "C02", "C01" ] },
    "AX": { "game": "listen", "competencies": [ "C08", "C02" ] },
    "AR": { "game": "listen", "competencies": [ "C08", "C01", "C02" ] },
  },
} as const satisfies StageSheet;
