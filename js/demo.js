// A made-up viewer's 2026, built on real films and real credits, so the app works without a key.
// Crowd scores and vote counts are approximate TMDB figures.
import { filmKey } from './importer.js';

// title, year, directors, cinematographers, cast, runtime, genres, country, language, crowd vote, vote count, your rating, liked
const F = [
  ['In the Mood for Love', 2000, 'Wong Kar-wai', 'Christopher Doyle|Mark Lee Ping-bing', 'Tony Leung Chiu-wai|Maggie Cheung', 98, 'Drama|Romance', 'HK', 'cn', 8.1, 3100, 5, 1],
  ['Chungking Express', 1994, 'Wong Kar-wai', 'Christopher Doyle|Andrew Lau', 'Tony Leung Chiu-wai|Faye Wong|Takeshi Kaneshiro|Brigitte Lin', 102, 'Drama|Romance', 'HK', 'cn', 8.0, 2300, 5, 1],
  ['Fallen Angels', 1995, 'Wong Kar-wai', 'Christopher Doyle', 'Leon Lai|Michelle Reis|Takeshi Kaneshiro', 99, 'Drama|Crime', 'HK', 'cn', 7.6, 900, 4.5, 1],
  ['Happy Together', 1997, 'Wong Kar-wai', 'Christopher Doyle', 'Leslie Cheung|Tony Leung Chiu-wai', 96, 'Drama|Romance', 'HK', 'cn', 7.7, 1000, 4.5, 0],
  ['Days of Being Wild', 1990, 'Wong Kar-wai', 'Christopher Doyle', 'Leslie Cheung|Maggie Cheung|Andy Lau', 94, 'Drama|Romance', 'HK', 'cn', 7.4, 500, 4, 0],
  ['First Cow', 2019, 'Kelly Reichardt', 'Christopher Blauvelt', 'John Magaro|Orion Lee|Toby Jones', 122, 'Drama|Western', 'US', 'en', 7.0, 700, 5, 1],
  ['Showing Up', 2022, 'Kelly Reichardt', 'Christopher Blauvelt', 'Michelle Williams|Hong Chau|André Benjamin', 108, 'Drama|Comedy', 'US', 'en', 6.4, 160, 4, 0],
  ['Certain Women', 2016, 'Kelly Reichardt', 'Christopher Blauvelt', 'Laura Dern|Kristen Stewart|Michelle Williams|Lily Gladstone', 107, 'Drama', 'US', 'en', 6.2, 560, 4.5, 1],
  ['Wendy and Lucy', 2008, 'Kelly Reichardt', 'Sam Levy', 'Michelle Williams|Will Patton', 80, 'Drama', 'US', 'en', 6.6, 420, 4, 0],
  ["Meek's Cutoff", 2010, 'Kelly Reichardt', 'Christopher Blauvelt', 'Michelle Williams|Bruce Greenwood|Paul Dano', 104, 'Drama|Western', 'US', 'en', 6.2, 400, 4.5, 0],
  ['Perfect Days', 2023, 'Wim Wenders', 'Franz Lustig', 'Koji Yakusho|Tokio Emoto|Arisa Nakano', 124, 'Drama', 'JP', 'ja', 7.8, 1300, 4.5, 1],
  ['Paris, Texas', 1984, 'Wim Wenders', 'Robby Müller', 'Harry Dean Stanton|Nastassja Kinski|Dean Stockwell', 145, 'Drama', 'DE', 'en', 8.0, 1500, 5, 1],
  ['Wings of Desire', 1987, 'Wim Wenders', 'Henri Alekan', 'Bruno Ganz|Solveig Dommartin|Peter Falk', 128, 'Drama|Fantasy', 'DE', 'de', 7.9, 1300, 4, 0],
  ['Past Lives', 2023, 'Celine Song', 'Shabier Kirchner', 'Greta Lee|Teo Yoo|John Magaro', 106, 'Drama|Romance', 'US', 'en', 7.7, 1600, 4.5, 1],
  ['Aftersun', 2022, 'Charlotte Wells', 'Gregory Oke', 'Paul Mescal|Frankie Corio|Celia Rowlson-Hall', 102, 'Drama', 'GB', 'en', 7.7, 2200, 5, 1],
  ['Moonlight', 2016, 'Barry Jenkins', 'James Laxton', 'Trevante Rhodes|Mahershala Ali|Naomie Harris', 111, 'Drama', 'US', 'en', 7.4, 7400, 4.5, 0],
  ['If Beale Street Could Talk', 2018, 'Barry Jenkins', 'James Laxton', 'KiKi Layne|Stephan James|Regina King', 119, 'Drama|Romance', 'US', 'en', 7.1, 1700, 4, 0],
  ['Burning', 2018, 'Lee Chang-dong', 'Hong Kyung-pyo', 'Yoo Ah-in|Steven Yeun|Jun Jong-seo', 148, 'Drama|Mystery', 'KR', 'ko', 7.4, 2400, 5, 1],
  ['Parasite', 2019, 'Bong Joon-ho', 'Hong Kyung-pyo', 'Song Kang-ho|Choi Woo-shik|Park So-dam|Lee Sun-kyun', 133, 'Thriller|Drama', 'KR', 'ko', 8.5, 19000, 4.5, 0],
  ['Memories of Murder', 2003, 'Bong Joon-ho', 'Kim Hyung-koo', 'Song Kang-ho|Kim Sang-kyung', 132, 'Crime|Thriller', 'KR', 'ko', 8.1, 2600, 4.5, 0],
  ['Mother', 2009, 'Bong Joon-ho', 'Hong Kyung-pyo', 'Kim Hye-ja|Won Bin', 129, 'Drama|Thriller', 'KR', 'ko', 7.8, 1100, 4, 0],
  ['Decision to Leave', 2022, 'Park Chan-wook', 'Kim Ji-yong', 'Tang Wei|Park Hae-il', 139, 'Mystery|Romance', 'KR', 'ko', 7.3, 1200, 4, 0],
  ['The Handmaiden', 2016, 'Park Chan-wook', 'Chung Chung-hoon', 'Kim Min-hee|Kim Tae-ri|Ha Jung-woo', 145, 'Thriller|Drama', 'KR', 'ko', 8.1, 3400, 4.5, 0],
  ['Drive My Car', 2021, 'Ryusuke Hamaguchi', 'Hidetoshi Shinomiya', 'Hidetoshi Nishijima|Toko Miura|Reika Kirishima', 179, 'Drama', 'JP', 'ja', 7.6, 1000, 5, 1],
  ['Evil Does Not Exist', 2023, 'Ryusuke Hamaguchi', 'Yoshio Kitagawa', 'Hitoshi Omika|Ryo Nishikawa', 106, 'Drama', 'JP', 'ja', 6.8, 250, 4, 0],
  ['Wheel of Fortune and Fantasy', 2021, 'Ryusuke Hamaguchi', 'Yukiko Iioka', 'Kotone Furukawa|Kiyohiko Shibukawa', 121, 'Drama|Romance', 'JP', 'ja', 7.3, 330, 4.5, 0],
  ['Tokyo Story', 1953, 'Yasujirō Ozu', 'Yuharu Atsuta', 'Chishū Ryū|Setsuko Hara|Chieko Higashiyama', 136, 'Drama', 'JP', 'ja', 8.1, 1000, 5, 1],
  ['Late Spring', 1949, 'Yasujirō Ozu', 'Yuharu Atsuta', 'Setsuko Hara|Chishū Ryū', 108, 'Drama', 'JP', 'ja', 8.0, 330, 4.5, 0],
  ['Stalker', 1979, 'Andrei Tarkovsky', 'Alexander Knyazhinsky', 'Alexander Kaidanovsky|Anatoly Solonitsyn|Nikolai Grinko', 162, 'Science Fiction|Drama', 'SU', 'ru', 8.1, 2000, 4.5, 0],
  ['Mirror', 1975, 'Andrei Tarkovsky', 'Georgy Rerberg', 'Margarita Terekhova|Ignat Daniltsev', 107, 'Drama', 'SU', 'ru', 7.9, 800, 4, 0],
  ['Jeanne Dielman, 23 quai du Commerce, 1080 Bruxelles', 1975, 'Chantal Akerman', 'Babette Mangolte', 'Delphine Seyrig|Jan Decorte', 202, 'Drama', 'BE', 'fr', 7.4, 500, 5, 1],
  ['Beau Travail', 1999, 'Claire Denis', 'Agnès Godard', 'Denis Lavant|Grégoire Colin|Michel Subor', 92, 'Drama', 'FR', 'fr', 7.1, 500, 4.5, 0],
  ['Portrait of a Lady on Fire', 2019, 'Céline Sciamma', 'Claire Mathon', 'Noémie Merlant|Adèle Haenel|Luàna Bajrami', 122, 'Drama|Romance', 'FR', 'fr', 8.1, 3200, 5, 1],
  ['Petite Maman', 2021, 'Céline Sciamma', 'Claire Mathon', 'Joséphine Sanz|Gabrielle Sanz', 73, 'Drama|Fantasy', 'FR', 'fr', 7.3, 500, 4, 0],
  ['Anatomy of a Fall', 2023, 'Justine Triet', 'Simon Beaufils', 'Sandra Hüller|Swann Arlaud|Milo Machado-Graner', 152, 'Drama|Mystery', 'FR', 'fr', 7.6, 2600, 4, 0],
  ['The Zone of Interest', 2023, 'Jonathan Glazer', 'Łukasz Żal', 'Christian Friedel|Sandra Hüller', 105, 'Drama|History', 'GB', 'de', 7.0, 2100, 4.5, 0],
  ['La Chimera', 2023, 'Alice Rohrwacher', 'Hélène Louvart', "Josh O'Connor|Carol Duarte|Isabella Rossellini", 131, 'Drama|Fantasy', 'IT', 'it', 6.9, 300, 4.5, 1],
  ['Happy as Lazzaro', 2018, 'Alice Rohrwacher', 'Hélène Louvart', 'Adriano Tardiolo|Alba Rohrwacher', 125, 'Drama|Fantasy', 'IT', 'it', 7.2, 600, 4, 0],
  ['Pather Panchali', 1955, 'Satyajit Ray', 'Subrata Mitra', 'Kanu Banerjee|Karuna Banerjee|Subir Banerjee', 125, 'Drama', 'IN', 'bn', 8.0, 400, 5, 1],
  ['Charulata', 1964, 'Satyajit Ray', 'Subrata Mitra', 'Madhabi Mukherjee|Soumitra Chatterjee', 117, 'Drama|Romance', 'IN', 'bn', 7.9, 150, 4.5, 0],
  ['All We Imagine as Light', 2024, 'Payal Kapadia', 'Ranabir Das', 'Kani Kusruti|Divya Prabha|Chhaya Kadam', 118, 'Drama', 'IN', 'ml', 7.0, 300, 4.5, 1],
  ['Close-Up', 1990, 'Abbas Kiarostami', 'Ali Reza Zarrindast', 'Hossain Sabzian|Mohsen Makhmalbaf', 98, 'Drama|Documentary', 'IR', 'fa', 7.9, 500, 5, 1],
  ['Taste of Cherry', 1997, 'Abbas Kiarostami', 'Homayun Payvar', 'Homayoun Ershadi|Abdolrahman Bagheri', 95, 'Drama', 'IR', 'fa', 7.3, 500, 4, 0],
  ['Cléo from 5 to 7', 1962, 'Agnès Varda', 'Jean Rabier', 'Corinne Marchand|Antoine Bourseiller', 90, 'Drama', 'FR', 'fr', 7.6, 700, 4.5, 0],
  ['Vagabond', 1985, 'Agnès Varda', 'Patrick Blossier', 'Sandrine Bonnaire|Macha Méril', 105, 'Drama', 'FR', 'fr', 7.6, 400, 4, 0],
  ['Mulholland Drive', 2001, 'David Lynch', 'Peter Deming', 'Naomi Watts|Laura Harring|Justin Theroux', 147, 'Mystery|Thriller', 'US', 'en', 7.9, 5400, 5, 1],
  ['Blue Velvet', 1986, 'David Lynch', 'Frederick Elmes', 'Kyle MacLachlan|Isabella Rossellini|Dennis Hopper|Laura Dern', 120, 'Mystery|Thriller', 'US', 'en', 7.4, 3100, 4, 0],
  ['Lost Highway', 1997, 'David Lynch', 'Peter Deming', 'Bill Pullman|Patricia Arquette|Balthazar Getty', 135, 'Mystery|Thriller', 'US', 'en', 7.6, 2200, 4, 0],
  ['There Will Be Blood', 2007, 'Paul Thomas Anderson', 'Robert Elswit', 'Daniel Day-Lewis|Paul Dano|Kevin J. O\'Connor', 158, 'Drama', 'US', 'en', 8.1, 6900, 5, 1],
  ['Punch-Drunk Love', 2002, 'Paul Thomas Anderson', 'Robert Elswit', 'Adam Sandler|Emily Watson|Philip Seymour Hoffman', 95, 'Comedy|Romance', 'US', 'en', 7.2, 2200, 4.5, 0],
  ['Licorice Pizza', 2021, 'Paul Thomas Anderson', 'Paul Thomas Anderson|Michael Bauman', 'Alana Haim|Cooper Hoffman|Sean Penn', 133, 'Comedy|Drama', 'US', 'en', 6.9, 1800, 4, 0],
  ['One Battle After Another', 2025, 'Paul Thomas Anderson', 'Michael Bauman', 'Leonardo DiCaprio|Sean Penn|Chase Infiniti|Benicio del Toro', 162, 'Thriller|Comedy', 'US', 'en', 7.5, 1900, 4.5, 1],
  ['The Florida Project', 2017, 'Sean Baker', 'Alexis Zabé', 'Brooklynn Prince|Bria Vinaite|Willem Dafoe', 111, 'Drama', 'US', 'en', 7.4, 3000, 4.5, 0],
  ['Anora', 2024, 'Sean Baker', 'Drew Daniels', 'Mikey Madison|Mark Eydelshteyn|Yura Borisov', 139, 'Comedy|Drama', 'US', 'en', 7.0, 2500, 4, 0],
  ['Red Rocket', 2021, 'Sean Baker', 'Drew Daniels', 'Simon Rex|Bree Elrod|Suzanna Son', 128, 'Comedy|Drama', 'US', 'en', 6.9, 500, 4, 0],
  ['Tangerine', 2015, 'Sean Baker', 'Radium Cheung|Sean Baker', 'Kitana Kiki Rodriguez|Mya Taylor|James Ransone', 88, 'Comedy|Drama', 'US', 'en', 6.8, 600, 4, 0],
  ['Columbus', 2017, 'Kogonada', 'Elisha Christian', 'John Cho|Haley Lu Richardson|Parker Posey', 104, 'Drama', 'US', 'en', 7.0, 500, 4.5, 1],
  ['After Yang', 2021, 'Kogonada', 'Benjamin Loeb', 'Colin Farrell|Jodie Turner-Smith|Haley Lu Richardson', 96, 'Drama|Science Fiction', 'US', 'en', 6.6, 700, 4, 0],
  ['Lady Bird', 2017, 'Greta Gerwig', 'Sam Levy', 'Saoirse Ronan|Laurie Metcalf|Lucas Hedges', 94, 'Comedy|Drama', 'US', 'en', 7.3, 9000, 4, 0],
  ['Frances Ha', 2012, 'Noah Baumbach', 'Sam Levy', 'Greta Gerwig|Mickey Sumner|Adam Driver', 86, 'Comedy|Drama', 'US', 'en', 7.2, 1700, 4.5, 0],
  ['Barbie', 2023, 'Greta Gerwig', 'Rodrigo Prieto', 'Margot Robbie|Ryan Gosling|America Ferrera', 114, 'Comedy|Fantasy', 'US', 'en', 7.0, 9500, 3, 0],
  ['Killers of the Flower Moon', 2023, 'Martin Scorsese', 'Rodrigo Prieto', 'Leonardo DiCaprio|Lily Gladstone|Robert De Niro', 206, 'Crime|Drama', 'US', 'en', 7.5, 3600, 4, 0],
  ['Taxi Driver', 1976, 'Martin Scorsese', 'Michael Chapman', 'Robert De Niro|Jodie Foster|Cybill Shepherd', 114, 'Crime|Drama', 'US', 'en', 8.1, 12000, 4.5, 0],
  ['The Godfather', 1972, 'Francis Ford Coppola', 'Gordon Willis', 'Marlon Brando|Al Pacino|James Caan', 175, 'Crime|Drama', 'US', 'en', 8.7, 21000, 4, 0],
  ['Oppenheimer', 2023, 'Christopher Nolan', 'Hoyte van Hoytema', 'Cillian Murphy|Emily Blunt|Robert Downey Jr.', 181, 'Drama|History', 'US', 'en', 8.1, 10000, 3.5, 0],
  ['The Dark Knight', 2008, 'Christopher Nolan', 'Wally Pfister', 'Christian Bale|Heath Ledger|Aaron Eckhart', 152, 'Action|Crime', 'US', 'en', 8.5, 33000, 3, 0],
  ['Nope', 2022, 'Jordan Peele', 'Hoyte van Hoytema', 'Daniel Kaluuya|Keke Palmer|Steven Yeun', 130, 'Horror|Science Fiction', 'US', 'en', 6.8, 4000, 4, 0],
  ['Dune: Part Two', 2024, 'Denis Villeneuve', 'Greig Fraser', 'Timothée Chalamet|Zendaya|Rebecca Ferguson', 167, 'Science Fiction|Adventure', 'US', 'en', 8.1, 7000, 3.5, 0],
  ['Challengers', 2024, 'Luca Guadagnino', 'Sayombhu Mukdeeprom', "Zendaya|Mike Faist|Josh O'Connor", 131, 'Drama|Romance', 'US', 'en', 7.0, 2000, 4.5, 1],
  ['The Brutalist', 2024, 'Brady Corbet', 'Lol Crawley', 'Adrien Brody|Felicity Jones|Guy Pearce', 215, 'Drama', 'US', 'en', 7.0, 1500, 4, 0],
  ['The Substance', 2024, 'Coralie Fargeat', 'Benjamin Kračun', 'Demi Moore|Margaret Qualley|Dennis Quaid', 141, 'Horror|Science Fiction', 'GB', 'en', 7.1, 4500, 4, 0],
  ['Conclave', 2024, 'Edward Berger', 'Stéphane Fontaine', 'Ralph Fiennes|Stanley Tucci|Isabella Rossellini', 120, 'Drama|Thriller', 'US', 'en', 7.1, 2500, 3.5, 0],
  ['Sinners', 2025, 'Ryan Coogler', 'Autumn Durald Arkapaw', 'Michael B. Jordan|Hailee Steinfeld|Miles Caton', 137, 'Horror|Drama', 'US', 'en', 7.5, 2500, 4.5, 0],
  ['Uncut Gems', 2019, 'Josh Safdie|Benny Safdie', 'Darius Khondji', 'Adam Sandler|Julia Fox|Kevin Garnett', 135, 'Crime|Thriller', 'US', 'en', 7.1, 5000, 4, 0],
  ['Mad Max: Fury Road', 2015, 'George Miller', 'John Seale', 'Tom Hardy|Charlize Theron|Nicholas Hoult', 121, 'Action|Adventure', 'AU', 'en', 7.6, 22000, 4.5, 0],
  ['Furiosa: A Mad Max Saga', 2024, 'George Miller', 'Simon Duggan', 'Anya Taylor-Joy|Chris Hemsworth|Tom Burke', 149, 'Action|Adventure', 'AU', 'en', 7.5, 3000, 4, 0],
  ['Everything Everywhere All at Once', 2022, 'Daniel Kwan|Daniel Scheinert', 'Larkin Seiple', 'Michelle Yeoh|Ke Huy Quan|Stephanie Hsu', 140, 'Action|Comedy', 'US', 'en', 7.8, 7000, 3.5, 0],
  ['Vertigo', 1958, 'Alfred Hitchcock', 'Robert Burks', 'James Stewart|Kim Novak|Barbara Bel Geddes', 128, 'Mystery|Thriller', 'US', 'en', 8.0, 5800, 4.5, 0],
  ['Rear Window', 1954, 'Alfred Hitchcock', 'Robert Burks', 'James Stewart|Grace Kelly|Thelma Ritter', 112, 'Mystery|Thriller', 'US', 'en', 8.3, 6500, 4, 0],
  ['Barry Lyndon', 1975, 'Stanley Kubrick', 'John Alcott', "Ryan O'Neal|Marisa Berenson|Patrick Magee", 185, 'Drama|History', 'GB', 'en', 7.9, 2500, 5, 1],
  ['Babylon', 2022, 'Damien Chazelle', 'Linus Sandgren', 'Brad Pitt|Margot Robbie|Diego Calva', 189, 'Drama|Comedy', 'US', 'en', 7.1, 3500, 4.5, 0],
  ['Speed Racer', 2008, 'Lana Wachowski|Lilly Wachowski', 'David Tattersall', 'Emile Hirsch|Christina Ricci|John Goodman', 135, 'Action|Family', 'US', 'en', 6.1, 2100, 4.5, 1],
  ['Showgirls', 1995, 'Paul Verhoeven', 'Jost Vacano', 'Elizabeth Berkley|Kyle MacLachlan|Gina Gershon', 131, 'Drama', 'US', 'en', 5.0, 1300, 4, 0],
  ['Avengers: Endgame', 2019, 'Anthony Russo|Joe Russo', 'Trent Opaloch', 'Robert Downey Jr.|Chris Evans|Scarlett Johansson', 181, 'Action|Science Fiction', 'US', 'en', 8.2, 26000, 2, 0],
  ['Joker', 2019, 'Todd Phillips', 'Lawrence Sher', 'Joaquin Phoenix|Robert De Niro|Zazie Beetz', 122, 'Crime|Thriller', 'US', 'en', 8.1, 26000, 1.5, 0],
  ['Green Book', 2018, 'Peter Farrelly', 'Sean Porter', 'Viggo Mortensen|Mahershala Ali|Linda Cardellini', 130, 'Drama|Comedy', 'US', 'en', 8.2, 12000, 1.5, 0],
];

// Recommendations TMDB would plausibly return. Popular ones get filtered out by the gem finder.
const R = (title, year, votes, vote) => ({ id: `${title}-${year}`, title, year, poster: null, votes, vote });
const RECS = {
  'In the Mood for Love': [R('Millennium Mambo', 2001, 380, 7.0), R('2046', 2004, 1100, 7.4), R('A Brighter Summer Day', 1991, 420, 8.2), R('La La Land', 2016, 17000, 7.9)],
  'Chungking Express': [R('As Tears Go By', 1988, 300, 6.6), R('A Brighter Summer Day', 1991, 420, 8.2), R('Fallen Angels', 1995, 900, 7.6)],
  'First Cow': [R('Old Joy', 2006, 160, 6.6), R('Night Moves', 2013, 400, 5.9)],
  'Drive My Car': [R('Asako I & II', 2018, 260, 6.8), R('Happy Hour', 2015, 120, 7.6)],
  'Perfect Days': [R('Days', 2020, 90, 6.9), R('Tokyo Sonata', 2008, 330, 7.3)],
  'Burning': [R('Poetry', 2010, 330, 7.7), R('Secret Sunshine', 2007, 260, 7.4), R('Parasite', 2019, 19000, 8.5)],
  'Aftersun': [R('The Souvenir', 2019, 420, 6.3), R('Return to Seoul', 2022, 300, 7.0), R('La La Land', 2016, 17000, 7.9)],
  'Jeanne Dielman, 23 quai du Commerce, 1080 Bruxelles': [R('News from Home', 1977, 90, 7.2), R('Old Joy', 2006, 160, 6.6)],
  'Close-Up': [R("Where Is the Friend's House?", 1987, 280, 7.7), R('A Brighter Summer Day', 1991, 420, 8.2)],
  'Portrait of a Lady on Fire': [R('Water Lilies', 2007, 400, 6.6), R('Call Me by Your Name', 2017, 12000, 8.1)],
  'Paris, Texas': [R('Alice in the Cities', 1974, 210, 7.7)],
  'Pather Panchali': [R('Aparajito', 1956, 210, 8.0), R('The Music Room', 1958, 120, 7.6)],
  'Tokyo Story': [R('Floating Weeds', 1959, 200, 7.8), R('Days', 2020, 90, 6.9)],
  'Mulholland Drive': [R('Inland Empire', 2006, 800, 6.8)],
};

function rng(seed) { return () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296); }

export function buildDemo() {
  const rand = rng(2026);
  const films = [], entries = [], meta = new Map();
  const split = s => s.split('|');
  const iso = day => new Date(Date.UTC(2026, 0, 1 + day)).toISOString().slice(0, 10);

  F.forEach(([name, year, dir, dp, cast, runtime, genres, country, lang, vote, votes, rating, liked], i) => {
    const key = filmKey(name, year);
    films.push({ key, name, year, rating, liked: !!liked });
    meta.set(key, {
      id: 9000 + i, title: name, year, runtime, genres: split(genres), countries: [country], lang,
      vote, votes, poster: null, directors: split(dir), dps: split(dp), cast: split(cast), recs: RECS[name] || [],
    });
    // Spread viewings across Jan-Nov 2026, heavier in spring and autumn.
    const t = rand();
    const day = Math.floor(t < 0.32 ? 50 + rand() * 60 : t < 0.62 ? 240 + rand() * 90 : rand() * 333);
    entries.push({ key, date: iso(day), rating, rewatch: false });
  });

  // A Wong Kar-wai week in March, plus a few rewatches.
  const wkw = ['In the Mood for Love', 'Chungking Express', 'Fallen Angels', 'Happy Together', 'Days of Being Wild'];
  wkw.forEach((n, i) => { const e = entries.find(x => x.key === filmKey(n, F.find(f => f[0] === n)[1])); e.date = iso(66 + i); });
  const again = [['In the Mood for Love', 2000, 140], ['In the Mood for Love', 2000, 301], ['Chungking Express', 1994, 205], ['Paris, Texas', 1984, 318], ['Aftersun', 2022, 330]];
  again.forEach(([n, y, d]) => entries.push({ key: filmKey(n, y), date: iso(d), rating: films.find(f => f.name === n).rating, rewatch: true }));

  return {
    lib: { username: 'nightshift', films, entries, watchlist: [], reviewCount: 41, datesApprox: false },
    meta,
  };
}
