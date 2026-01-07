import * as admin from 'firebase-admin';
import { setGlobalOptions } from 'firebase-functions/v2/options';

// Initialize Firebase Admin
admin.initializeApp();

// Set global options for all functions
setGlobalOptions({
    region: 'us-central1',
    memory: '256MiB',
    timeoutSeconds: 300,
});

// Export aggregation functions
export { dailyAggregation } from './aggregators/dailyAggregation';
export { weeklyAggregation } from './aggregators/weeklyAggregation';
export { monthlyAggregation } from './aggregators/monthlyAggregation';
export { manualAggregate } from './aggregators/manualAggregate';

import { onRequest } from 'firebase-functions/v2/https';
import app from './api';

export const api = onRequest({
    cors: true,
    region: 'us-central1',
}, app);
