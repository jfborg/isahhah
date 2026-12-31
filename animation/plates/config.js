// Camera and exposure choices for each plate. Anything not listed uses the
// defaults in studio.js: exposures at the start, middle and working position.
// times are seconds, or the moments recorded in library.json by the motion build.
const profile={az:-66},front={az:-12},wall={az:-70},support={az:-58};
const pair=(extra={})=>({times:['other','work'],...extra}); // the same moment on each side
export const PLATES={
 // Squats and lunges
 squat:{az:-50},shallowSquat:{az:-50},pauseSquat:{az:-50},slowSquat:{az:-50},narrowSquat:{az:-50},chairSquat:{az:-58},sumoSquat:{az:-22},wallSit:{az:-64},
 splitL:support,splitR:support,splitSwitch:support,reverse:profile,lateral:front,sideSquat:front,
 hinge:profile,staggerHinge:{...profile,times:['start',1.12,1.87]},calf:support,slowCalf:support,calfSingle:support,
 // Conditioning: alternate sides instead of start-to-end
 march:pair({az:-56}),crossMarch:pair({az:-40}),driveMarch:pair({az:-60}),easyMarch:pair({az:-56}),forwardMarch:{az:-62},
 knee:pair({az:-56}),standingCrunch:pair({az:-40}),frontKick:{az:-62},jack:{az:-12},sideStep:{az:-12,times:['start',.36,.62]},doubleStep:{az:-12,times:['start',.36,.62]},
 punch:pair({az:-52}),uppercut:pair({az:-52}),boxerStep:pair({az:-46}),stepReach:{az:-36},
 heelDig:pair({az:-52}),heelReach:{az:-52},toeTap:pair(front),curl:{az:-66},
 sideLegRaise:front,backLegRaise:profile,
 // Mobility and stretches
 circles:{az:-30},ankle:{az:-52},reach:pair({az:-20}),breathe:front,chest:{az:-24},upperBackStretch:{az:-54},
 stretchL:wall,stretchR:wall,wallPush:wall,hipFlexorStretchL:wall,hipFlexorStretchR:wall,quadStretchL:{az:70},quadStretchR:wall,hamstringStretchL:profile,hamstringStretchR:profile,
 // Floor
 wRaise:{az:58,el:30},wHold:{az:58,el:30},wSupported:{az:58,el:30},angel:{az:58,el:32},
 sideL:{az:-72},sideFullL:{az:-72},taps:{az:52,el:14},weightShift:{az:52,el:14},bridgeMarch:{az:74},birdEasy:{az:74},deadbug:{az:76,el:14}
};

// The hero rises from a crouch into a stride, gaining colour as it goes.
const ink=k=>['field','print',k];
export const FIELD='#38442b';
export const HERO={w:1240,h:900,az:-48,pad:.03,minSpan:1.2,shots:[
 {id:'squat',t:1.47,ink:ink(0),dx:-.265},{id:'squat',t:1.86,ink:ink(.12),dx:-.16},{id:'squat',t:1.95,ink:ink(.3),dx:-.07},{id:'squat',t:2.07,ink:ink(.58),dx:.035},{id:'driveMarch',t:'work',ink:'print',dx:.165}]};
export const PUSH={w:1240,h:640,az:74,el:10,mat:false,shots:[0,.56,.74,.89,1.28].map((t,i)=>({t,ink:i===4?'print':ink(i*.17)}))};
