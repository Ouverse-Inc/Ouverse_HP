/* ひな形の種類と部品の対応 */
import { Board } from './Board';
import { Capture } from './Capture';
import { Forecast } from './Forecast';
import { Inspect } from './Inspect';
import { Ledger } from './Ledger';
import { Map } from './Map';
import { Margin } from './Margin';
import { Match } from './Match';
import { Sensor } from './Sensor';
import { Sheet } from './Sheet';
import { Stock } from './Stock';
import { Talk } from './Talk';
import { Timeline } from './Timeline';
import type { ComponentType } from 'react';
import type { KindProps, MockKind } from '../types';

export const KINDS: { [K in MockKind]: ComponentType<KindProps<K>> } = { board: Board, match: Match, capture: Capture, stock: Stock, inspect: Inspect, forecast: Forecast, map: Map, ledger: Ledger, talk: Talk, sheet: Sheet, sensor: Sensor, timeline: Timeline, margin: Margin };
