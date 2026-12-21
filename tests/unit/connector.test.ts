import {it} from 'node:test';
import assert from 'node:assert/strict';
import {MockConnector} from '../../src/connector/MockConnector.ts';
import {CONFIG} from '../../src/data/config.ts';
import {createAppStore,selectBudget,selectCart} from '../../src/store/index.ts';
import {parse} from '../../src/lib/constraints/parse.ts';
import {apply,effectiveCap} from '../../src/lib/constraints/apply.ts';
import {rankFeed} from '../../src/lib/fitsFilter.ts';
it('validates all seeded catalog data and constraint parsing',async()=>{
 const c=new MockConnector(0),rs=await c.search_restaurants({addressId:'demo'}),vs=await c.search_restaurants_dineout({});
 assert.equal(rs.length,8);assert.equal(vs.length,5);assert.ok(vs.every(v=>v.menu.length>=30&&v.menu.length<=40));
 for(const [input,expected] of [['Veg high-protein dinner under ₹185 all-in','FOOD_FILTER'],['Dineout for 4 friends (mixed) under ₹1,500','DINEOUT_GROUP'],['hello there','UNKNOWN']] as const)assert.equal(parse(input).intent,expected);
 const f=apply(parse('Veg high-protein dinner under ₹185 all-in'));
 assert.equal(effectiveCap(f,18800),18500);assert.equal(rankFeed(rs,f,CONFIG.delivery,18500).filter(x=>x.status?.kind==='fits').length,3);
 assert.equal(parse('Dine out for four people under Rs 1.5k veg').budget,150000);
 assert.equal(parse('pizza below 250 before tax').capBasis,'menu');
});
it('propagates mock checkout to wallet, cart and ledger exactly once',async()=>{
 const adapter=new MockConnector(0),s=createAppStore(adapter);
 await s.getState().loadCatalog();s.getState().saveBudget(150000,'monthly','standard');
 assert.equal(selectBudget(s.getState()).remaining,113200);
 const r=s.getState().restaurants[0];s.getState().setMeal(r.id,[r.menu[0].id,r.menu[1].id]);
 assert.equal(selectCart(s.getState())?.bill.total,17403);
 const result=await Promise.all([s.getState().placeOrder(),s.getState().placeOrder()]);
 assert.deepEqual(result,[true,false]);assert.equal(selectBudget(s.getState()).remaining,95797);assert.equal(selectBudget(s.getState()).cap,19100);assert.equal(s.getState().ledger.length,3);assert.equal(s.getState().cart,null);
 s.getState().reset();assert.equal(selectBudget(s.getState()).remaining,113200);
});
it('connector failures are retryable and direct request keys idempotent',async()=>{
 const c=new MockConnector(0);c.failNext();await assert.rejects(c.search_restaurants({addressId:'demo'}));
 const r=(await c.search_restaurants({addressId:'demo'}))[0];
 await c.update_food_cart({restaurantId:r.id,addressId:'demo',cartItems:[{dishId:r.menu[0].id,qty:1}],config:CONFIG.delivery});
 const a=c.place_food_order({addressId:'demo',requestId:'same-food'}),b=c.place_food_order({addressId:'demo',requestId:'same-food'});assert.equal(a,b);assert.deepEqual(await a,await b);
 const v=(await c.search_restaurants_dineout({}))[0];const x=c.book_table({restaurantId:v.id,slotId:'19:30',guests:4,requestId:'same-book'});const y=c.book_table({restaurantId:v.id,slotId:'19:30',guests:4,requestId:'same-book'});assert.equal(x,y);assert.deepEqual(await x,await y);
});
