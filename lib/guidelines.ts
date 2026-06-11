import type { Citation } from './types';

export const USPSTF_2022_C: Citation = {
  source: 'USPSTF', year: 2022,
  url: 'https://www.uspreventiveservicestaskforce.org/uspstf/recommendation/aspirin-to-prevent-cardiovascular-disease-preventive-medication',
  quote: 'Grade C: individualize aspirin initiation for adults 40-59 with >=10% 10-year CVD risk.',
};
export const USPSTF_2022_D: Citation = {
  source: 'USPSTF', year: 2022, url: USPSTF_2022_C.url,
  quote: 'Grade D: do not initiate aspirin for primary prevention in adults 60 years or older.',
};
export const ACC_SECONDARY: Citation = {
  source: 'ACC/AHA', year: 2019,
  url: 'https://www.acc.org/latest-in-cardiology/articles/2022/04/27/20/41/new-uspstf-recommendation-on-aspirin-in-cvd',
  quote: 'Aspirin remains indicated for secondary prevention in established ASCVD.',
};
export const USPSTF_2016: Citation = {
  source: 'USPSTF', year: 2016, url: USPSTF_2022_C.url,
  quote: '2016 (superseded): initiate low-dose aspirin for adults 50-69 with >=10% 10-year CVD risk.',
};
export const USPSTF_BLEEDING: Citation = {
  source: 'USPSTF', year: 2022, url: USPSTF_2022_C.url,
  quote: 'Aspirin should not be initiated in patients at increased risk for bleeding (e.g., GI ulcers, concurrent anticoagulant/NSAID use, or bleeding disorders).',
};
export const USPSTF_NO_NET_BENEFIT: Citation = {
  source: 'USPSTF', year: 2022, url: USPSTF_2022_C.url,
  quote: 'For adults under 40, or those below the 10-year CVD risk threshold, the evidence is insufficient to support initiating aspirin for primary prevention.',
};
