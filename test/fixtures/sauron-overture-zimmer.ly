\version "2.24.0"
\language "english"

global = { \key d \minor \time 4/4 }

% ===== ПАТТЕРНЫ =====
% S-мотив (3+3+2): D-F-E
sA   = { d'4. f'4. e'4 }
% L-мотив (Bb major): F-Bb-C | D-C-Bb | A-F
lA   = { f'2 bf'4 c''4 | d''2 c''4 bf'4 | a'2 f'2 | r2 r2 }
% Остинато 16-ми по D2 — «дрожь» Циммера
ost16 = { d,16-. d-. d-. d-. d-. d-. d-. d-. d-. d-. d-. d-. d-. d-. d-. d- }
% Остинато 8-ми — «дыхание» в лирике
ost8  = { d,8-. d-. d-. d-. d-. d-. d-. d- }
% Tremolo высоких струнных
trem  = { d''16 d'' d'' d'' d'' d'' d'' d'' d'' d'' d'' d'' d'' d'' d'' d'' }

% ===== ФЛЕЙТЫ =====
fl1 = \fixed c' {
  \global
  R1*8 R1*16 R1*16 R1*16
  \repeat unfold 4 { \lA }
  R1*16
  \repeat unfold 8 { d''4. f''4. e''4 }
  R1*4
  \repeat unfold 4 { d''4. f''4. e''4 }
  R1*8
}
fl2 = \fl1

% ===== ГОБОИ / АНГЛ. РОЖОК =====
ob = \fixed c' {
  \global
  R1*8 R1*16 R1*16 R1*16
  \repeat unfold 4 { \lA }
  R1*16 R1*16 R1*8
}
eh = \ob

% ===== КЛАРНЕТЫ =====
cl = \fixed c' {
  \global
  R1*8 R1*16 R1*16 R1*16 R1*16 R1*16 R1*16 R1*8
}

% ===== БАС-КЛАРНЕТ (sub-bass drone + остинато) =====
bcl = \fixed c' {
  \global
  \tempo "I. Ashes" 4 = 54
  \repeat unfold 7 { d,,1\pp ~ } d,,1
  \tempo "II. The Shadow Rises" 4 = 100
  \repeat unfold 16 { \ost16 }
  \tempo "III. Sauron's Theme" 4 = 108
  d,,1\fff ~ d,,1 ~ d,,1 ~ d,,1
  \repeat unfold 12 { \ost16 }
  \tempo "IV. The Ring" 4 = 112
  \repeat unfold 16 { \ost16 }
  \tempo "V. The Light" 4 = 96
  \repeat unfold 16 { \ost8 }
  \tempo "VI. Conflict" 4 = 120
  \repeat unfold 16 { \ost16 }
  \tempo "VII. Climax" 4 = 132
  d,,1\fff ~ d,,1 ~ d,,1 ~ d,,1
  \repeat unfold 12 { \ost16 }
  \tempo "VIII. Question" 4 = 48
  \repeat unfold 7 { d,,1\pp ~ } d,,1
}

% ===== ФАГОТЫ / КОНТРФАГОТ =====
bn = \fixed c' {
  \global
  R1*8
  \repeat unfold 16 { \ost16 }
  \repeat unfold 16 { \ost16 }
  \repeat unfold 16 { \ost16 }
  \repeat unfold 16 { \ost8 }
  \repeat unfold 16 { \ost16 }
  \repeat unfold 16 { \ost16 }
  R1*8
}
cbn = \bcl

% ===== ВАЛТОРНЫ =====
hn = \fixed c' {
  \global
  R1*8 R1*16 R1*16
  \repeat unfold 16 { d'4. f'4. e'4 }
  R1*16
  \repeat unfold 16 { d'4. f'4. e'4 }
  \repeat unfold 16 { d'4. f'4. e'4 }
  R1*8
}

% ===== ТРУБЫ =====
tpt = \fixed c' {
  \global
  R1*8 R1*16 R1*16
  \repeat unfold 16 { d'4. f'4. e'4 }
  R1*16
  \repeat unfold 16 { d'4. f'4. e'4 }
  \repeat unfold 16 { d'4. f'4. e'4 }
  R1*8
}

% ===== ТРОМБОНЫ =====
tbn = \fixed c' {
  \global
  R1*8
  \repeat unfold 16 { \ost16 }
  d,1\fff ~ d,1 ~ d,1 ~ d,1
  \repeat unfold 12 { \ost16 }
  \repeat unfold 16 { \ost16 }
  \repeat unfold 16 { \ost8 }
  \repeat unfold 16 { \ost16 }
  d,1\fff ~ d,1 ~ d,1 ~ d,1
  \repeat unfold 12 { \ost16 }
  R1*8
}

% ===== ТУБА =====
tuba = \tbn

% ===== ЛИТАВРЫ =====
timp = \fixed c' {
  \global
  \repeat unfold 8 { d,1:32\pp }
  \repeat unfold 16 { d,4\mp d,4 r2 }
  \repeat unfold 8 { d,1:32\f }
  \repeat unfold 8 { d,8\f d, d, d, d, d, d, d, }
  \repeat unfold 16 { d,4\mp r2. }
  \repeat unfold 8 { d,1:32\f }
  \repeat unfold 16 { d,4\fff d, d, d, d, d, d, d, }
  R1*8
}

% ===== ПЕРКУССИЯ (DrumStaff) =====
perc = \drummode {
  \time 4/4
  R1*8
  \repeat unfold 16 { hh16 hh hh hh hh hh hh hh hh hh hh hh hh hh hh hh }
  \repeat unfold 16 { hh16 hh hh hh hh hh hh hh hh hh hh hh hh hh hh hh }
  \repeat unfold 16 { hh16 hh hh hh hh hh hh hh hh hh hh hh hh hh hh hh }
  R1*16
  \repeat unfold 16 { hh16 hh hh hh hh hh hh hh hh hh hh hh hh hh hh hh }
  \repeat unfold 16 { bd8 sn8 bd8 sn8 bd8 sn8 bd8 sn8 }
  R1*8
}

% ===== АРФА / ЧЕЛЕСТА =====
harp = \fixed c' {
  \global
  R1*8 R1*16 R1*16 R1*16
  \repeat unfold 4 {
    <f' bf' d''>1 | <bf' d'' f''>1 | <d'' f'' bf''>1 | <f'' bf'' d'''>1
  }
  R1*16 R1*16 R1*8
}
cel = \fixed c' {
  \global
  R1*8 R1*16 R1*16 R1*16
  \repeat unfold 4 {
    d''1\pp | f''1 | bf''1 | f''1
  }
  R1*16 R1*16 R1*8
}

% ===== SYNTH PAD (орган как подкладка) =====
pad = \fixed c' {
  \global
  \repeat unfold 8 { d,1\pp }
  \repeat unfold 16 { d,1\pp }
  \repeat unfold 16 { d,1\mp }
  \repeat unfold 16 { d,1\mp }
  \repeat unfold 16 { d,1\pp }
  \repeat unfold 16 { d,1\mf }
  \repeat unfold 16 { d,1\f }
  R1*8
}

% ===== СТРУННЫЕ =====
vln1 = \fixed c' {
  \global
  R1*8
  R1*8
  \repeat unfold 8 { \trem }
  \repeat unfold 8 { \trem }
  \repeat unfold 8 { \trem }
  \repeat unfold 16 { d''4. f''4. e''4 }
  \repeat unfold 4 { \lA }
  \repeat unfold 16 { d''4. f''4. e''4 }
  \repeat unfold 16 { d''4. f''4. e''4 }
  R1*8
}
vln2 = \fixed c' {
  \global
  R1*8
  \repeat unfold 8 { \trem }
  \repeat unfold 16 { \trem }
  \repeat unfold 16 { \trem }
  \repeat unfold 16 { d''4. f''4. e''4 }
  \repeat unfold 4 { \lA }
  \repeat unfold 16 { d''4. f''4. e''4 }
  \repeat unfold 16 { d''4. f''4. e''4 }
  R1*8
}
vla = \fixed c' {
  \global
  R1*8
  \repeat unfold 16 { \ost16 }
  \repeat unfold 16 { \ost16 }
  \repeat unfold 16 { \ost16 }
  \repeat unfold 16 { \ost8 }
  \repeat unfold 16 { \ost16 }
  \repeat unfold 16 { \ost16 }
  R1*8
}
vc = \vla
cb = \vla

% ===== ПАРТИТУРА =====
\score {
  <<
    \new StaffGroup \with { instrumentName = "Woodwinds" } <<
      \new Staff \with { instrumentName = "Fl. 1" } \fl1
      \new Staff \with { instrumentName = "Fl. 2" } \fl2
      \new Staff \with { instrumentName = "Ob." } \ob
      \new Staff \with { instrumentName = "C. ingl." } \eh
      \new Staff \with { instrumentName = "Cl." } \cl
      \new Staff \with { instrumentName = "B. cl." } \bcl
      \new Staff \with { instrumentName = "Bn." } \bn
      \new Staff \with { instrumentName = "Cbn." } \cbn
    >>
    \new StaffGroup \with { instrumentName = "Brass" } <<
      \new Staff \with { instrumentName = "Hn. 1-4" } \hn
      \new Staff \with { instrumentName = "Tpt." } \tpt
      \new Staff \with { instrumentName = "Tbn. 1-3" } \tbn
      \new Staff \with { instrumentName = "Tuba" } \tuba
    >>
    \new StaffGroup \with { instrumentName = "Percussion" } <<
      \new Staff \with { instrumentName = "Timp." } \timp
      \new DrumStaff \with { instrumentName = "Perc." } \perc
    >>
    \new StaffGroup \with { instrumentName = "Other" } <<
      \new Staff \with { instrumentName = "Harp" } \harp
      \new Staff \with { instrumentName = "Cel." } \cel
      \new Staff \with { instrumentName = "Pad" } \pad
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