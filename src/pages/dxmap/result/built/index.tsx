/* 建設・工事業のために専用に作った 6 つの画面 */
import type { ComponentType } from 'react';
import type { BuiltId } from '../../built';
import { Bids } from './Bids';
import { Billing } from './Billing';
import { Cost } from './Cost';
import { Daily } from './Daily';
import { Payables } from './Payables';
import { Schedule } from './Schedule';
import type { BuiltProps } from './shared';
import './built.css';

export const BUILT_VIEWS: Record<BuiltId, ComponentType<BuiltProps>> = { bids: Bids, schedule: Schedule, daily: Daily, cost: Cost, payables: Payables, billing: Billing };
