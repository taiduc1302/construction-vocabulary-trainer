import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  normalizeRecall,recallMatches,mergeTermMetadata,typedPromptCandidates,pickTypedPrompt,
  drawingLabelTerms,pictureQuestionPool,pickDrawingLabel,estimatorChallengesForPool,pickEstimatorChallenge,
  filterByCategory,selectPracticePool,preferUnseen,buildUniqueOptions,focusRecencyMultiplier,mixedPracticeModes
} from '../src/practice-engine.js';

const terms=[
  {id:'duct-bank',term:'duct bank',category:'electrical',translation_ru:['банк каналов'],translation_vi:['ống cáp'],definition_en:'Concrete encasement containing multiple conduits.',scenario:'Several conduits are grouped inside concrete.'},
  {id:'conduit',term:'conduit',category:'electrical',translation_ru:['труба'],translation_vi:['ống luồn'],definition_en:'A raceway for cable.',scenario:'Cable is pulled through a protective raceway.'},
  {id:'ditch',term:'ditch',category:'drainage',translation_ru:['канава'],translation_vi:['mương'],definition_en:'An open drainage channel.',scenario:'Surface runoff travels through an open channel.'},
  {id:'culvert',term:'culvert',category:'drainage',translation_ru:['водопропускная труба'],translation_vi:['cống'],definition_en:'A drainage pipe under a road.',scenario:'Water passes beneath a road through a pipe.'}
];
const records={
  'duct-bank':{status:'learning',wrong:1,due:'2026-09-01T00:00:00.000Z'},
  conduit:{status:'new',wrong:0,due:null},
  ditch:{status:'review',wrong:0,due:'2099-01-01T00:00:00.000Z'},
  culvert:{status:'new',wrong:2,due:null}
};
const recordFor=id=>records[id];
const dueNow=record=>Boolean(record.due&&record.due<'2026-09-15T00:00:00.000Z');
const weaknessScore=record=>record.wrong||0;

assert.equal(normalizeRecall(' Tie-in '),'tie in');
assert.equal(recallMatches('tie in','tie-in'),true);
assert.equal(recallMatches('water main','watermain'),true,'spacing variants should match');
assert.equal(recallMatches('D.B.','duct bank',['DB']),true,'aliases should be accepted');
assert.doesNotThrow(()=>recallMatches('duct bank','duct bank',42),'malformed alias metadata should not crash recall');
assert.equal(recallMatches('storm sewer','sanitary sewer'),false);

const enriched=mergeTermMetadata(terms,{terms:{'duct-bank':{aliases_en:['ductbank'],drawing_labels:['DB']},culvert:{drawing_labels:['CULV']}}});
assert.deepEqual(enriched[0].aliases_en,['ductbank']);
assert.deepEqual(enriched[0].drawing_labels,['DB']);
assert.deepEqual(drawingLabelTerms(enriched).map(t=>t.id),['duct-bank','culvert']);
assert.equal(pickDrawingLabel(enriched[0],()=>0),'DB');
const prompts=typedPromptCandidates(enriched[0]);
assert.ok(prompts.some(p=>p.kind==='ru'));
assert.ok(prompts.some(p=>p.kind==='vi'));
assert.ok(prompts.some(p=>p.kind==='definition'));
assert.ok(prompts.some(p=>p.kind==='scenario'));
assert.ok(prompts.some(p=>p.kind==='drawing-label'));
assert.equal(pickTypedPrompt(enriched[0],()=>0).kind,'ru');
// A translation prompt is asked only in the learner's own support language.
const withUkrainian={...enriched[0],translation_uk:['водопропускна труба']};
const translationKinds=language=>typedPromptCandidates(withUkrainian,language).map(p=>p.kind).filter(kind=>['ru','vi','uk'].includes(kind));
assert.deepEqual(translationKinds('uk'),['uk']);
assert.deepEqual(translationKinds('vi'),['vi']);
assert.deepEqual(translationKinds('en'),[]);
assert.deepEqual(translationKinds(undefined),['ru','vi','uk']);
assert.doesNotThrow(()=>mergeTermMetadata(terms,{terms:{'duct-bank':{aliases_en:42,drawing_labels:null}}}));

const aliasLeakTerm={
  id:'rfi',term:'RFI',aliases_en:['request for information'],translation_ru:['запрос информации'],translation_vi:['yêu cầu thông tin'],
  definition_en:'Request for Information: a formal clarification question.',
  scenario:'A conflict in the drawings needs formal clarification.'
};
const aliasSafePrompts=typedPromptCandidates(aliasLeakTerm);
assert.equal(aliasSafePrompts.some(p=>p.kind==='definition'),false,'typed prompts must not expose an accepted English alias');
assert.equal(aliasSafePrompts.some(p=>p.kind==='scenario'),true,'safe scenarios should remain available');

const challenges=[
  {id:'duct-cost',term_id:'duct-bank',options:[{text:'A',correct:true},{text:'B',correct:false}]},
  {id:'culvert-check',term_id:'culvert',options:[{text:'A',correct:true},{text:'B',correct:false}]}
];
assert.deepEqual(estimatorChallengesForPool(challenges,[enriched[0]]).map(c=>c.id),['duct-cost']);
assert.equal(pickEstimatorChallenge(challenges,[enriched[3]],()=>0).id,'culvert-check');
assert.equal(pickEstimatorChallenge(challenges,[enriched[1]],()=>0),null);
assert.equal(pickEstimatorChallenge(challenges,[enriched[0],enriched[3]],()=>0,new Set(['duct-bank'])).id,'culvert-check','Estimator selection must prefer unshown target terms');
assert.equal(pickEstimatorChallenge(challenges,[enriched[0],enriched[3]],()=>0,new Set(['duct-bank','culvert'])).id,'duct-cost','After all eligible terms have been shown, repeats are allowed');

assert.deepEqual(filterByCategory(terms,'drainage').map(t=>t.id),['ditch','culvert']);
assert.deepEqual(selectPracticePool({terms,scope:'focus',category:'all',focusIds:new Set(['duct-bank']),recordFor,dueNow,weaknessScore}).map(t=>t.id),['duct-bank']);
assert.deepEqual(selectPracticePool({terms,scope:'focus',category:'drainage',focusIds:new Set(['duct-bank']),recordFor,dueNow,weaknessScore}),[],'focus scope must not silently fall back to non-focus words');
assert.deepEqual(selectPracticePool({terms,scope:'due',category:'drainage',focusIds:new Set(),recordFor,dueNow,weaknessScore}),[],'due scope must stay strict after category filtering');
assert.deepEqual(selectPracticePool({terms,scope:'new',category:'drainage',focusIds:new Set(),recordFor,dueNow,weaknessScore}).map(t=>t.id),['culvert']);
assert.deepEqual(selectPracticePool({terms,scope:'weak',category:'all',focusIds:new Set(),recordFor,dueNow,weaknessScore}).map(t=>t.id),['duct-bank','culvert']);

assert.deepEqual(preferUnseen(terms,new Set(['duct-bank','conduit','ditch'])).map(t=>t.id),['culvert']);
assert.equal(preferUnseen(terms,new Set(terms.map(t=>t.id))).length,terms.length,'pool should reset after all terms have been seen');
assert.deepEqual(buildUniqueOptions('duct bank',['conduit','conduit'],['ditch','culvert']),['duct bank','conduit','ditch','culvert']);

const translationModes=['en-ru','ru-en','uk-en','vi-en'];
const languages={en:[],ru:['en-ru','ru-en'],uk:['uk-en'],vi:['vi-en']};
for(const [language,expected] of Object.entries(languages)){
  const modes=mixedPracticeModes(language);
  assert.deepEqual(modes.filter(m=>translationModes.includes(m)),expected,`Mixed practice for "${language}" must ask only in that language`);
  assert.equal(modes.length-expected.length,8,`Mixed practice for "${language}" must keep the eight question types without a translation`);
}
assert.deepEqual(mixedPracticeModes(undefined),mixedPracticeModes('en'),'Without a chosen language there are no translation questions');

const now=Date.parse('2026-09-19T12:00:00Z');
assert.equal(focusRecencyMultiplier({last_requested_at:'2026-09-18'},now),3,'very recent focus words should get the strongest boost');
assert.equal(focusRecencyMultiplier({last_requested_at:'2026-09-10'},now),2,'recent focus words should retain a moderate boost');
assert.equal(focusRecencyMultiplier({last_requested_at:'2026-08-25'},now),1.5,'month-old focus words should keep a smaller boost');
assert.equal(focusRecencyMultiplier({last_requested_at:'2026-01-01'},now),1,'old focus words should not be permanently over-weighted');
assert.equal(focusRecencyMultiplier({last_requested_at:'bad-date'},now),1,'malformed focus dates should be neutral');

// Picture questions: only terms with a drawing of their own, and in a mixed session no repeat before unseen terms.
{
  const pool=['a','b','c'].map(id=>({id})),own=term=>term.id!=='b';
  const ask=options=>pictureQuestionPool(pool,own,options).map(term=>term.id);
  assert.deepEqual(ask(),['a','c']);
  assert.deepEqual(ask({seenIds:new Set(['a','c'])}),['a','c'],'picture practice itself may repeat');
  assert.deepEqual(ask({seenIds:new Set(['a','c']),avoidRepeats:true}),[],'b is still unseen, so mixed practice asks it another way');
  assert.deepEqual(ask({seenIds:new Set(['a','b','c']),avoidRepeats:true}),['a','c']);
  const app=fs.readFileSync(new URL('../src/app.js',import.meta.url),'utf8');
  assert.match(app,/pictureQuestionPool\(pool,hasOwnDrawing,/,'the app asks pictures from this pool');
}

console.log('Practice-engine tests OK: recall normalization, alias-safe prompts, metadata merge, focus recency weighting, drawing labels, estimator selection, strict scopes, mixed practice languages, unseen preference and option uniqueness.');
