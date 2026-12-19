\version "2.24.0"
\language "english"

% ============================================================
% "Саурон" — увертюра для оркестра
% Партитура in C (концертный строй). Без слов.
% 112 тактов. Разделы:
% A 1-8   "Пепел"
% B 9-16  "Тень поднимается"
% C 17-32 "Тема Саурона"
% D 33-40 Переход
% E 41-56 "Тема Сопротивления"
% F 57-64 Первый конфликт
% G 65-80 Схватка
% H 81-96 Кульминация
% I 97-104 Обрыв
% J 105-112 Кода-вопрос
% ============================================================

global = {
  \key d \minor
  \time 4/4
}

globalPerc = {
  \time 4/4
}

% ---------- Мотивы ----------
sNoLast = { d4 f8 e cs4 r4 }
sFull   = { d4 f8 e cs4 d4 }
ost     = { \tuplet 3/2 { d8 a bf a f e } \tuplet 3/2 { d8 a bf a f e } }
lFull   = { f2 bf4 c4 | d2 c4 bf4 | a2 f2 | r2 r2 }

restAll = {
  R1*8 R1*8 R1*16 R1*8 R1*16 R1*8 R1*16 R1*16 R1*8 R1*8
}

% ---------- Деревянные ----------
picc = \relative c'' {
  \global
  \tempo "I. Ashes" 4 = 60
  R1*8 R1*8 R1*16 R1*8 R1*16 R1*8 R1*16
  \tempo "V. Climax" 4 = 96
  d2\fff f4 e | cs2 d2 | d2 f4 e | cs2 d2 | R1*12 |
  \tempo "VI. Cut" 4 = 40
  R1*8 R1*8
}

fl1 = \relative c'' {
  \global
  R1*8 R1*8
  \repeat unfold 16 { sFull }
  R1*8
  \repeat unfold 4 { lFull }
  R1*8
  \repeat unfold 16 { sFull }
  \repeat unfold 16 { sFull }
  R1*8 R1*8
}

fl2 = \relative c'' { \global \restAll }
ob1 = \relative c'' {
  \global
  R1*8 R1*8 R1*16 R1*8
  \repeat unfold 4 { lFull }
  R1*8 R1*16 R1*16 R1*8 R1*8
}
ob2 = \relative c'' { \global \restAll }

eh = \relative c' {
  \global
  R1*8 R1*8 R1*16 R1*8
  \repeat unfold 4 { lFull }
  R1*8 R1*16 R1*8 R1*8
}

cl1 = \relative c'' { \global \restAll }
cl2 = \relative c'' { \global \restAll }

bcl = \relative c {
  \global
  R1*8
  \repeat unfold 8 { ost }
  R1*16 R1*8 R1*16 R1*8 R1*16 R1*16 R1*8 R1*8
}

bn1 = \relative c { \global \restAll }
bn2 = \relative c { \global \restAll }

cbn = \relative c {
  \global
  R1*8
  \repeat unfold 8 { ost }
  R1*16 R1*8 R1*16 R1*8 R1*16 R1*16 R1*8 R1*8
}

% ---------- Медные ----------
hn12 = \relative c' {
  \global
  R1*8 R1*8
  \repeat unfold 16 { sFull }
  R1*8
  \repeat unfold 4 { lFull }
  R1*8
  \repeat unfold 16 { sFull }
  \repeat unfold 16 { sFull }
  R1*8 R1*8
}

hn34 = \relative c {
  \global
  R1*8
  \repeat unfold 8 { ost }
  R1*16 R1*8 R1*16 R1*8
  \repeat unfold 16 { sFull }
  R1*16 R1*8 R1*8
}

tpt12 = \relative c' {
  \global
  R1*8 R1*8 R1*16 R1*8 R1*16 R1*8
  \repeat unfold 16 { sFull }
  \repeat unfold 16 { sFull }
  R1*8 R1*8
}

tpt3 = \relative c' { \global \restAll }

tbn123 = \relative c {
  \global
  R1*8 R1*8
  \repeat unfold 16 { sFull }
  R1*8 R1*16 R1*8
  \repeat unfold 16 { sFull }
  \repeat unfold 16 { sFull }
  R1*8 R1*8
}

tuba = \relative c {
  \global
  R1*8
  \repeat unfold 8 { ost }
  R1*16 R1*8 R1*16 R1*8 R1*16 R1*16 R1*8 R1*8
}

% ---------- Ударные ----------
timp = \relative c {
  \global
  R1*8 R1*8 R1*16 R1*8 R1*16 R1*8 R1*16 R1*16 R1*8
  R1*6 d2\fff d2
}

perc = \drummode {
  \globalPerc
  R1*8
  \repeat unfold 8 { bd4 sn8 sn bd4 sn4 }
  R1*16 R1*8 R1*16 R1*8 R1*16 R1*16 R1*8 R1*8
}

% ---------- Прочие ----------
harp = \relative c' {
  \global
  R1*8 R1*8 R1*16 R1*8
  \repeat unfold 4 { lFull }
  R1*8 R1*16 R1*8 R1*8
}

cel = \relative c'' { \global \restAll }
organ = \relative c' { \global \restAll }

% ---------- Струнные ----------
vln1 = \relative c'' {
  \global
  R1*8 R1*8
  \repeat unfold 16 { sFull }
  R1*8
  \repeat unfold 4 { lFull }
  R1*8
  \repeat unfold 16 { sFull }
  \repeat unfold 16 { sFull }
  R1*8 R1*8
}

vln2 = \relative c'' {
  \global
  R1*8
  \repeat unfold 8 { ost }
  R1*16 R1*8
  \repeat unfold 4 { lFull }
  R1*8 R1*16 R1*16 R1*8 R1*8
}

vla = \relative c' {
  \global
  \clef alto
  R1*8
  \repeat unfold 8 { ost }
  R1*16 R1*8
  \repeat unfold 4 { lFull }
  R1*8 R1*16 R1*16 R1*8 R1*8
}

vc = \relative c {
  \global
  \clef bass
  R1*8
  \repeat unfold 8 { ost }
  R1*16 R1*8 R1*16 R1*8 R1*16 R1*16 R1*8 R1*8
}

cb = \relative c {
  \global
  \clef bass
  R1*8
  \repeat unfold 8 { ost }
  R1*16 R1*8 R1*16 R1*8 R1*16 R1*16 R1*8 R1*8
}

% ============================================================
\score {
  <<
    \new StaffGroup \with { instrumentName = "Woodwinds" } <<
      \new Staff \with { instrumentName = "Picc." } \picc
      \new Staff \with { instrumentName = "Fl. 1" } \fl1
      \new Staff \with { instrumentName = "Fl. 2" } \fl2
      \new Staff \with { instrumentName = "Ob. 1" } \ob1
      \new Staff \with { instrumentName = "Ob. 2" } \ob2
      \new Staff \with { instrumentName = "C. ingl." } \eh
      \new Staff \with { instrumentName = "Cl. 1" } \cl1
      \new Staff \with { instrumentName = "Cl. 2" } \cl2
      \new Staff \with { instrumentName = "B. cl." } \bcl
      \new Staff \with { instrumentName = "Bn. 1" } \bn1
      \new Staff \with { instrumentName = "Bn. 2" } \bn2
      \new Staff \with { instrumentName = "Cbn." } \cbn
    >>

    \new StaffGroup \with { instrumentName = "Brass" } <<
      \new Staff \with { instrumentName = "Hn. 1-2" } \hn12
      \new Staff \with { instrumentName = "Hn. 3-4" } \hn34
      \new Staff \with { instrumentName = "Tpt. 1-2" } \tpt12
      \new Staff \with { instrumentName = "Tpt. 3" } \tpt3
      \new Staff \with { instrumentName = "Tbn. 1-3" } \tbn123
      \new Staff \with { instrumentName = "Tuba" } \tuba
    >>

    \new StaffGroup \with { instrumentName = "Percussion" } <<
      \new Staff \with { instrumentName = "Timp." } \timp
      \new DrumStaff \with { instrumentName = "Perc." } \perc
    >>

    \new StaffGroup \with { instrumentName = "Other" } <<
      \new Staff \with { instrumentName = "Harp" } \harp
      \new Staff \with { instrumentName = "Cel." } \cel
      \new Staff \with { instrumentName = "Organ" } \organ
    >>

    \new StaffGroup \with { instrumentName = "Strings" } <<
      \new Staff \with { instrumentName = "Vln. 1" } \vln1
      \new Staff \with { instrumentName = "Vln. 2" } \vln2
      \new Staff \with { instrumentName = "Vla." } \vla
      \new Staff \with { instrumentName = "Vc." } \vc
      \new Staff \with { instrumentName = "Cb." } \cb
    >>
  >>
  \layout { }
  \midi { }
}