% The meaning of a utopia. Facts come from solve.py; everything here is exact.
% S is a scenario: "none", or one hidden condition ("only") being true.

applies(R,P,S) :- rule(R,M,_,_), relevant(M,P), scenario(S), not blocked(R,P), not hidden(R,S).
hidden(R,S)    :- only(R,L), scenario(S), S != L.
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
conflict(clash,R,Q,P,S) :- live(R,P,S), live(Q,PP,S), rule(R,M,must,A), rule(Q,N,must,B), clash(M,A,N,B), together(P,PP).
together(P,P) :- person(P).
together(P,place(O)) :- person(P), person(place(O)).
together(place(O),P) :- person(P), person(place(O)).

ruledout(M,P,A,S) :- live(R,P,S), rule(R,M,never,A).
nothing_left(M,P,S) :- relevant(M,P), scenario(S), ruledout(M,P,_,S), ruledout(M,P,A,S) : answer(M,A).

% a choice handed over, with fewer than two answers left to choose from
no_choice(B,P,S) :- handed(B,P), open(B,M), scenario(S), #count { A : answer(M,A), not ruledout(M,P,A,S) } < 2.

% an order that cannot be carried out for this person
broken(R,P,S) :- live(R,P,S), rule(R,M,must,A), impossible(M,P,A).

% --- what is settled when no hidden condition is in play
says(M,P,A)   :- live(R,P,"none"), rule(R,M,must,A), not impossible(M,P,A).
says(M,P,A)   :- live(R,P,"none"), rule(R,M,may,A), not impossible(M,P,A).
bound(M,P)    :- live(R,P,"none"), rule(R,M,must,A), not impossible(M,P,A).
covered(M,P)  :- says(M,P,_).
covered(M,P)  :- handed(B,P), open(B,M).
hole(M,P)     :- relevant(M,P), not covered(M,P).
noted(M,P)    :- lookedat(B,P), silent(B,M).

% a promise with nobody named to keep it
unkept(R)     :- live(R,_,_), rule(R,M,must,_), promise(M), not by(R).

% nobody must step in for this person, and no rule lets them walk away
trapped(P)    :- hole("abuse",P), relevant("leave",P), not walks(P).
walks(P)      :- says("leave",P,"goes_with_a_share").
walks(P)      :- says("leave",P,"goes_with_nothing").
% the utopia says work is needed, and nothing says who does it
worker        :- live(R,_,_), rule(R,"upkeep",M,A), M != never, A != "machines".
worker        :- live(R,_,_), rule(R,"work_duty",must,A), A != "own_choice", A != "excused".
unmanned      :- assumed("work_needed",yes), not worker.

% --- reasons
fails(R,I)    :- rests(R,I,X,V), world(X,W), V != W.
stands(R)     :- reason(R,I), not fails(R,I).
lost(R)       :- reason(R,_), not stands(R).
given(R)      :- reason(R,_).
unreasoned(R) :- rule(R,_,_,_), not given(R).
torn(X)       :- assumed(X,yes), assumed(X,no).
