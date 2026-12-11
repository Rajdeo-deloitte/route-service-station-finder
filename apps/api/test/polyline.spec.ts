import { decodePolyline } from '../src/route-search/polyline';
describe('decodePolyline',()=>{it('decodes the canonical sample',()=>{const p=decodePolyline('_p~iF~ps|U_ulLnnqC_mqNvxq`@');expect(p).toHaveLength(3);expect(p[0]).toEqual({latitude:38.5,longitude:-120.2});});});
