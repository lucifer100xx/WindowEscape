import {describe,expect,it,vi} from 'vitest';
import {useSleep,sleepDimFactor} from './sleep';
describe('sleep fade',()=>{
  it('dims gradually and safely holds the final dim state after the timer finishes',()=>{
    const s=useSleep.getState();s.configure({minutes:10,fadeMinutes:20,stopAtEnd:true,dim:true});
    expect(useSleep.getState().fadeMinutes).toBe(10);
    vi.spyOn(Date,'now').mockReturnValue(1000);s.start();
    expect(useSleep.getState().endsAt).toBe(601000);
    expect(sleepDimFactor(301000,1000,601000)).toBeCloseTo(.625);
    s.finish();expect(useSleep.getState().finishedDim).toBe(true);
    s.cancel();expect(useSleep.getState().finishedDim).toBe(false);
    vi.restoreAllMocks();
  });
  it('does not leave a dim state if playback is intended to continue',()=>{
    const s=useSleep.getState();s.configure({stopAtEnd:false,dim:true});s.start();s.finish();
    expect(useSleep.getState().finishedDim).toBe(false);
  });
});
