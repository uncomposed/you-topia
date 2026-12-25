% The meaning of a utopia. Facts come from solve.py; everything here is exact.
% S is a scenario: which hidden conditions ("only" lines) are true. "none" means none are.

applies(R,P,S) :- rule(R,M,_,_), relevant(M,P), scenario(S), not blocked(R,P), not hidden(R,S).
hidden(R,S)    :- only(R,L), scenario(S), not active(S,L).
blocked(R,P)   :- cond(R,A), person(P), not has(P,A).
blocked(R,P)   :- cond(R,A), attr(P,A,V), not allows(R,A,V).
has(P,A)       :- attr(P,A,_).

beaten(R,P,S)  :- applies(R,P,S), overrides(Q,R), live(Q,P,S).
live(R,P,S)    :- applies(R,P,S), not beaten(R,P,S).

handed(B,P)    :- open(B,M), relevant(M,P), not blocked(B,P).
lookedat(B,P)  :- silent(B,M), relevant(M,P), not blocked(B,P).

% --- contradictions: two statements that cannot both hold for this person
conflict(two_orders,R,Q,P,S)   :- live(R,P,S), live(Q,P,S), R < Q, rule(R,M,must,A), rule(Q,M,must,B), A != B, not many(M).
conflict(ordered_and_banned,R,Q,P,S) :- live(R,P,S), live(Q,P,S), rule(R,M,must,A), rule(Q,M,never,A).
conflict(allowed_and_banned,R,Q,P,S) :- live(R,P,S), live(Q,P,S), rule(R,M,may,A), rule(Q,M,never,A).
conflict(fixed_but_allowed_otherwise,R,Q,P,S) :- live(R,P,S), live(Q,P,S), rule(R,M,must,A), rule(Q,M,may,B), A != B, not many(M).
conflict(handed_over_but_fixed,R,B,P,S) :- live(R,P,S), handed(B,P), rule(R,M,must,_), open(B,M), not many(M).
% across two matters. An answer is fixed by an order, or because every other answer is ruled out.
% (A clash marked strict needs an order on both sides.) If one side is fixed and the other only allowed, the permission can never be used, so that counts too.
leftover(M,P,A,S) :- relevant(M,P), scenario(S), answer(M,A), not ruledout(M,P,A,S), ruledout(M,P,_,S), ruledout(M,P,B,S) : answer(M,B), B != A.
fixes(R,M,A,P,S)  :- live(R,P,S), rule(R,M,must,A).
fixes(R,M,A,P,S)  :- leftover(M,P,A,S), live(R,P,S), rule(R,M,never,_).
allows_(R,M,A,P,S) :- live(R,P,S), rule(R,M,may,A).
conflict(clash,R,Q,P,S) :- fixes(R,M,A,P,S), fixes(Q,N,B,PP,S), clash(M,A,N,B), together(P,PP), fits(M,N,P,PP).
conflict(clash,R,Q,P,S) :- fixes(R,M,A,P,S), allows_(Q,N,B,PP,S), clash(M,A,N,B), not strict(M,A,N,B), together(P,PP), fits(M,N,P,PP).
conflict(clash,R,Q,P,S) :- allows_(R,M,A,P,S), fixes(Q,N,B,PP,S), clash(M,A,N,B), not strict(M,A,N,B), together(P,PP), fits(M,N,P,PP).
fits(M,N,P,PP) :- clash(M,_,N,_), together(P,PP), not only_for(M,N,_).
fits(M,N,P,PP) :- only_for(M,N,V), together(P,PP), attr(P,"standing",V).
fits(M,N,P,PP) :- only_for(M,N,V), together(P,PP), attr(PP,"standing",V).
together(P,P) :- person(P).
together(P,place(O)) :- person(P), person(place(O)).
together(place(O),P) :- person(P), person(place(O)).

ruledout(M,P,A,S) :- live(R,P,S), rule(R,M,never,A).
nothing_left(M,P,S) :- relevant(M,P), scenario(S), ruledout(M,P,_,S), ruledout(M,P,A,S) : answer(M,A).

% a choice handed over, with fewer than two answers left to choose from
no_choice(B,P,S) :- handed(B,P), open(B,M), scenario(S), #count { A : answer(M,A), not ruledout(M,P,A,S) } < 2.

% an order that cannot be carried out for this person
broken(R,P,S) :- live(R,P,S), rule(R,M,must,A), impossible(M,P,A).

% an answer that needs something the utopia itself says is false
undercut(R,X,P,S) :- live(R,P,S), rule(R,M,must,A), needs(M,A,X,V), assumed(X,W), W != V.

conflict(clash,R,Q,P,S) :- fixes(Q,N,X,P,S), implies(N,X,M,A), live(R,P,S), rule(R,M,never,A).
% one matter handed to two different deciders
conflict(two_deciders,B,C,P,"none") :- handed(B,P), handed(C,P), open(B,M), open(C,M), to(B,D), to(C,E), D < E.
% settled in one place, while whoever decides another matter may choose the opposite. Not a contradiction yet.
free(B,N,X,PP)   :- handed(B,PP), open(B,N), answer(N,X), not ruledout(N,PP,X,"none").
settles(R,M,A,P) :- fixes(R,M,A,P,"none").
settles(R,M,A,P) :- allows_(R,M,A,P,"none").
undone(R,B,P)    :- settles(R,M,A,P), free(B,N,X,PP), clash(M,A,N,X), not strict(M,A,N,X), together(P,PP), fits(M,N,P,PP).
undone(R,B,P)    :- settles(R,N,X,PP), free(B,M,A,P), clash(M,A,N,X), not strict(M,A,N,X), together(P,PP), fits(M,N,P,PP).
undone(R,B,P)    :- live(R,P,"none"), rule(R,M,never,A), free(B,N,X,P), implies(N,X,M,A), not excepted(R,A).
% the author has written the exception down, so it is no longer a surprise
excepted(R,A)    :- overrides(Q,R), rule(Q,_,may,A).
excepted(R,A)    :- overrides(Q,R), rule(Q,_,must,A).

% --- what is settled when no hidden condition is in play
says(M,P,A)   :- live(R,P,"none"), rule(R,M,must,A), not impossible(M,P,A).
says(M,P,A)   :- live(R,P,"none"), rule(R,M,may,A), not impossible(M,P,A).
says_if(M,P,A,S) :- live(R,P,S), rule(R,M,D,A), D != never, not impossible(M,P,A).
bound(M,P)    :- live(R,P,"none"), rule(R,M,must,A), not impossible(M,P,A).
covered(M,P)  :- says(M,P,_).
covered(M,P)  :- handed(B,P), open(B,M).
hole(M,P)     :- relevant(M,P), not covered(M,P).
noted(M,P)    :- lookedat(B,P), silent(B,M).

% a promise with nobody named to keep it
unkept(R)     :- live(R,_,_), rule(R,M,must,_), promise(M), not by(R).
unkept(R)     :- live(R,_,_), rule(R,M,never,A), failure(M,A), not by(R).

% nobody outside must step in for this person, and no rule lets them walk away
trapped(P)    :- relevant("abuse",P), not helped(P), relevant("leave",P), not walks(P).
% "may step in" is not "must step in", so only an order counts as help
helped(P)     :- live(R,P,"none"), rule(R,"abuse",must,"higher_authority").
walks(P)      :- says("leave_community",P,"goes_freely").
walks(P)      :- quits(P).
quits(P)      :- says("leave",P,"goes_with_a_share").
quits(P)      :- says("leave",P,"goes_with_nothing").
% the same question one level up, asked only where there are nations
remedy(A)     :- person(place(O)), says("nation_fails",place(O),A).
rescue        :- remedy("a_common_authority").
rescue        :- remedy("other_nations").
rescue        :- remedy("its_own_people").
trapped_nation(P) :- relevant("nation_fails",_), not rescue, not exit, relevant("leave",P), not quits(P).
% if the remedy is to move away, three things must hold: they let you go, somewhere takes you, you can get there
exit          :- remedy("they_may_leave").
held(P)       :- exit, relevant("leave",P), not quits(P).
no_door       :- exit, not door.
door          :- live(R,_,"none"), rule(R,"open_door",must,"always_one").
stuck(P)      :- exit, relevant("moving",P), not says("moving",P,"moves_alone"), not says("moving",P,"helped").
voiceless(P)  :- remedy("its_own_people"), relevant("say",P), not says("say",P,"yes").
hostage       :- says("second_supplier",_,"another_nation"), not firm.
firm          :- live(R,_,"none"), rule(R,"cut_off",must,A), A != "yes".
% a community may cut this person off, no other must take them in, and going abroad is not certain either
cuttable(P)   :- free(_,"refuse","cut_off",P).
cuttable(P)   :- says("refuse",P,"cut_off").
stranded(P)   :- cuttable(P), not other_home, not abroad(P).
abroad(P)     :- quits(P), door.
other_home    :- live(R,_,"none"), rule(R,"taken_in",must,"always_one").
% the world outside. Needing each other is only protection if it is stated; needing goods alone is a weakness.
exposed       :- says("around",_,"any_kind"), not shielded.
shielded      :- live(R,_,"none"), rule(R,"protected",M,_), M != never.
% fear of one danger protects a nation only while nobody suspects that nation of being the danger
pretext       :- sovereign, says("protected",_,"shared_danger").
dependent     :- says("goods",_,"cannot_do_without"), not firm.
% the utopia says work is needed, and nothing says who does it
worker        :- live(R,_,_), rule(R,"upkeep",M,A), M != never, A != "machines".
worker        :- live(R,_,_), rule(R,"work_duty",must,A), A != "own_choice", A != "excused".
unmanned      :- assumed("work_needed",yes), not worker.

% nobody can make a sovereign nation keep a promise that rests with it, or with nobody named
sovereign     :- live(R,_,"none"), rule(R,"above_nation",must,"no").
binding(R)    :- live(R,_,"none"), rule(R,M,must,_), promise(M).
binding(R)    :- live(R,_,"none"), rule(R,M,never,A), failure(M,A).
binding(R)    :- live(R,_,"none"), rule(R,M,must,A), guarantee(M,A).
breakable(R)  :- sovereign, binding(R), not by(R).
breakable(R)  :- sovereign, binding(R), keeper(R,"nation").

% --- reasons
fails(R,I)    :- rests(R,I,X,V), world(X,W), V != W.
stands(R)     :- reason(R,I), not fails(R,I).
lost(R)       :- reason(R,_), not stands(R).
given(R)      :- reason(R,_).
unreasoned(R) :- rule(R,_,_,_), not given(R).
torn(X)       :- assumed(X,yes), assumed(X,no).
