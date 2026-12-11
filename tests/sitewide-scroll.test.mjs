import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {installLeaderCriteriaPreview} from '../src/leader-criteria-preview.mjs';
import {installSitewideScroll,resetPageScroll,backToTopMarkup} from '../src/sitewide-scroll.mjs';
test('preview and scroll controllers safely initialise on server and test DOM stubs',()=>{
 assert.doesNotThrow(()=>installLeaderCriteriaPreview({}).dismiss());
 assert.doesNotThrow(()=>installSitewideScroll({}).sync());
});
test('back to top resets page and nested vertical tables, preserving horizontal evidence position',()=>{
 const roster={scrollTop:12000,scrollLeft:260},doc={scrollingElement:{scrollTop:900}};
 let options=null;
 resetPageScroll({querySelectorAll:()=>[roster]}, {scrollTo:o=>options=o},doc);
 assert.equal(roster.scrollTop,0);assert.equal(roster.scrollLeft,260);
 assert.equal(doc.scrollingElement.scrollTop,0);assert.equal(options.top,0);
 assert.match(backToTopMarkup(),/data-sitewide-back-top/);
});
test('scroll styles keep the non-Board header in flow and allow vertical scroll chaining',()=>{
 const css=readFileSync(new URL('../src/sitewide-scroll.css',import.meta.url),'utf8');
 assert.match(css,/position:sticky!important/);
 assert.match(css,/overscroll-behavior-y:auto!important/);
 assert.match(css,/backdrop-filter:none!important/);
});

test('the large Student Explorer table has no independent vertical scrolling viewport',()=>{
 const css=readFileSync(new URL('../src/sitewide-scroll.css',import.meta.url),'utf8');
 const rules=css.match(/#app #leader-student-explorer \.explorer-scroll\{([^}]+)\}/)?.[1]||'';
 assert.match(rules,/max-height:none!important/);
 assert.match(rules,/height:auto!important/);
 assert.match(rules,/overflow-x:auto!important/);
 assert.match(rules,/overflow-y:visible!important/);
});
