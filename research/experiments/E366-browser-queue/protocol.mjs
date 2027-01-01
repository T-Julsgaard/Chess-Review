export const cases=[
  {name:'healthy',faults:{}},
  {name:'transient',faults:{0:['crash']}},
  {name:'persistent',faults:{0:['crash','crash']}},
  {name:'systemic',faults:{0:['crash','crash'],2:['crash','crash']}},
  {name:'later',faults:{2:['crash']}},
  {name:'mismatched-depth',faults:{0:['mixed']}},
  {name:'winning-alternative',faults:{0:['alternative']}},
  {name:'cancel',faults:{0:['cancel']}}
];
export const trials=cases.flatMap((scenario,i)=>
  (i%2?['bounded','stock']:['stock','bounded']).map(arm=>({arm,scenario})));
