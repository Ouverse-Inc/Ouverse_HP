import type { ComponentType } from 'react';
import { BoardMock } from './BoardMock';
import { CaptureMock } from './CaptureMock';
import { ForecastMock } from './ForecastMock';
import { InspectMock } from './InspectMock';
import { LedgerMock } from './LedgerMock';
import { MapMock } from './MapMock';
import { MarginMock } from './MarginMock';
import { MatchMock } from './MatchMock';
import { SensorMock } from './SensorMock';
import { SheetMock } from './SheetMock';
import { StockMock } from './StockMock';
import { TalkMock } from './TalkMock';
import { TimelineMock } from './TimelineMock';
import type { Mock, MockKind, MockProps } from './types';

const VIEWS: { [K in MockKind]: ComponentType<MockProps<K>> } = {
  board: BoardMock, match: MatchMock, capture: CaptureMock, stock: StockMock, inspect: InspectMock, forecast: ForecastMock,
  map: MapMock, ledger: LedgerMock, talk: TalkMock, sheet: SheetMock, sensor: SensorMock, timeline: TimelineMock, margin: MarginMock,
};

function View<K extends MockKind>({ kind, data }: { kind: K; data: MockProps<K> }) {
  const Screen: ComponentType<MockProps<K>> = VIEWS[kind];
  return <Screen {...data} />;
}

/** 種類に合うひな形で、画面の例を出す。別の画面に替わったら、押した状態は元に戻る */
export const MockScreen = ({ kind, mock, title, touch, idle, after }: Mock & { title: string; touch: string }) => <View key={`${kind}${title}`} kind={kind} data={{ title, touch, mock, idle, after }} />;
