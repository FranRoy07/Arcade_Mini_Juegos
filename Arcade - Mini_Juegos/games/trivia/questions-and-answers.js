// Este archivo contiene las preguntas y respuestas para el juego de trivia. Cada pregunta tiene un conjunto de respuestas posibles y una respuesta correcta.
// Se expone como variable global (var) para poder usarla desde trivia.js sin módulos ES,
// así el juego funciona al abrir el HTML directamente (file://) con doble clic.
// La clave es el nombre de la categoría, y el valor es un array de objetos, donde cada objeto representa una pregunta con sus respuestas y la respuesta correcta.
// Dejar en minúsculas las claves para facilitar la comparación de texto.


var questionsAndAnswers = {
"capitales":[ 
    {"pregunta": "¿Cuál es la capital de Canadá?", 
    "respuestas":[
        "Toronto",
        "Vancouver",
        "Ottawa",
        "Montreal"
    ],
    "respuestaCorrecta": "Ottawa"
    },

    {"pregunta": "¿Qué capital europea está atravesada por el río Danubio?", 
    "respuestas":[
        "Praga",
        "Budapest",
        "Viena",
        "Bratislava"
    ],
    "respuestaCorrecta": "Budapest"
    },

    {"pregunta": "¿Cuál es la capital de Australia?", 
    "respuestas":[
        "Sidney",
        "Melbourne",
        "Perth",
        "Canberra"
    ],
    "respuestaCorrecta": "Canberra"
    },

    {"pregunta": "¿Qué capital africana se encuentra a mayor altitud?", 
    "respuestas":[
        "Addis Abeba",
        "Nairobi",
        "La Paz",
        "Kigali"
    ],
    "respuestaCorrecta": "La Paz"
    },
    {
    "pregunta": "¿Cuál es la capital de Perú?",
    "respuestas": [
        "Quito",
        "Lima", 
        "Brasilia",
        "Perú"
    ],
    "respuestaCorrecta": "Lima"
  },
  {
    "pregunta": "¿Cuál es la capital de Nueva Zelanda?",
    "respuestas": [
        "Auckland",
        "Christchurch",
        "Wellington",
        "Hamilton"],
    "respuestaCorrecta": "Wellington"
  },
  {
    "pregunta": "¿Cuál es la capital de Marruecos?",
    "respuestas": [
        "Casablanca",
        "Marrakech", 
        "Rabat", 
        "Fez"],
    "respuestaCorrecta": "Rabat"
  },
  {
    "pregunta": "¿Cuál es la capital de Suiza?",
    "respuestas": ["Zúrich", "Ginebra", "Berna", "Basilea"],
    "respuestaCorrecta": "Berna"
  },
  {
    "pregunta": "¿Cuál es la capital de Filipinas?",
    "respuestas": ["Cebú", "Manila", "Davao", "Quezon City"],
    "respuestaCorrecta": "Manila"
  },
  {
    "pregunta": "¿Cuál es la capital de Turquía?",
    "respuestas": ["Estambul", "Ankara", "Esmirna", "Bursa"],
    "respuestaCorrecta": "Ankara"
  }
],

"historia":[
    {"pregunta": "¿En qué año comenzó la Segunda Guerra Mundial?", 
    "respuestas":[
        "1939",
        "1940",
        "1941",
        "1942"
    ],
    "respuestaCorrecta": "1939"
    },

    {"pregunta": "¿Quién fue el primer presidente de los Estados Unidos?", 
    "respuestas":[
        "Abraham Lincoln",
        "George Washington",
        "Thomas Jefferson",
        "John Adams"
    ],
    "respuestaCorrecta": "George Washington"
    },

    {"pregunta": "¿Qué imperio construyó el Coliseo de Roma?", 
    "respuestas":[
        "Imperio Otomano",
        "Imperio Carthaginés",
        "Imperio Romano",
        "Imperio Bizantino"
    ],
    "respuestaCorrecta": "Imperio Romano"
    },

    {"pregunta": "¿Qué revolución tuvo como símbolo la toma de la Bastilla?", 
    "respuestas":[
        "Revolución Industrial",
        "Revolución Francesa",
        "Revolución Americana",
        "Revolución Rusa"
    ],
    "respuestaCorrecta": "Revolución Francesa"
    },
    {
    "pregunta": "¿En qué año cayó el Muro de Berlín?",
    "respuestas": ["1987", "1988", "1989", "1991"],
    "respuestaCorrecta": "1989"
  },
  {
    "pregunta": "¿Quién lideró la Revolución Rusa de 1917?",
    "respuestas": ["Stalin", "Lenin", "Trotsky", "Kerensky"],
    "respuestaCorrecta": "Lenin"
  },
  {
    "pregunta": "¿Qué tratado puso fin oficialmente a la Primera Guerra Mundial?",
    "respuestas": ["Tratado de París", "Tratado de Versalles", "Tratado de Tordesillas", "Tratado de Viena"],
    "respuestaCorrecta": "Tratado de Versalles"
  },
  {
    "pregunta": "¿Qué civilización construyó Machu Picchu?",
    "respuestas": ["Azteca", "Maya", "Inca", "Olmeca"],
    "respuestaCorrecta": "Inca"
  },
  {
    "pregunta": "¿En qué año llegó Cristóbal Colón a América?",
    "respuestas": ["1492", "1488", "1500", "1519"],
    "respuestaCorrecta": "1492"
  },
  {
    "pregunta": "¿Quién fue conocido como el Libertador de América?",
    "respuestas": ["José de San Martín", "Simón Bolívar", "Bernardo O'Higgins", "Antonio José de Sucre"],
    "respuestaCorrecta": "Simón Bolívar"
  },
],

"videojuegos":[
    {"pregunta": "¿Cuál de estos juegos pertenece a la saga Souls?", 
    "respuestas":[
        "The Witcher 3",
        "Dark Souls",
        "Skyrim",
        "Dragon Age"
    ],
    "respuestaCorrecta": "Dark Souls"
    },

    {"pregunta": "¿En qué videojuego aparece el personaje Link?", 
    "respuestas":[
        "The Legend of Zelda",
        "Final Fantasy",
        "Uncharted 4",
        "Assassin's Creed"
    ],
    "respuestaCorrecta": "The Legend of Zelda"
    },

    {"pregunta": "¿Qué empresa desarrolló Minecraft originalmente?", 
    "respuestas":[
        "Epic Games",
        "Riot Games",
        "Mojang",
        "Valve"
    ],
    "respuestaCorrecta": "Mojang"
    },

    {"pregunta": "¿Cuál de estos juegos es un battle royale?", 
    "respuestas":[
        "League of Legends",
        "Rocket League",
        "Counter-Strike: Global Offensive",
        "Fortnite"
    ],
    "respuestaCorrecta": "Fortnite"
    },
    {
    "pregunta": "¿Qué empresa desarrolló originalmente la saga Dark Souls?",
    "respuestas": ["Capcom", "FromSoftware", "Square Enix", "Bandai Namco"],
    "respuestaCorrecta": "FromSoftware"
  },
  {
    "pregunta": "¿En qué año se lanzó Minecraft oficialmente (versión 1.0)?",
    "respuestas": ["2009", "2010", "2011", "2012"],
    "respuestaCorrecta": "2011"
  },
  {
    "pregunta": "¿Qué consola introdujo el control con sensor de movimiento Wii Remote?",
    "respuestas": ["PlayStation 3", "Xbox 360", "Nintendo Wii", "Nintendo GameCube"],
    "respuestaCorrecta": "Nintendo Wii"
  },
  {
    "pregunta": "¿Cuál es el protagonista de Red Dead Redemption 2?",
    "respuestas": ["John Marston", "Arthur Morgan", "Dutch van der Linde", "Micah Bell"],
    "respuestaCorrecta": "Arthur Morgan"
  },
  {
    "pregunta": "¿Qué juego popularizó el modo battle royale en 2017?",
    "respuestas": ["Fortnite", "PUBG", "Apex Legends", "Warzone"],
    "respuestaCorrecta": "PUBG"
  },
  {
    "pregunta": "¿Qué compañía creó la saga The Witcher en videojuegos?",
    "respuestas": ["Ubisoft", "CD Projekt Red", "Bethesda", "BioWare"],
    "respuestaCorrecta": "CD Projekt Red"
  },
],

"entretenimiento":[
    {"pregunta": "¿Qué serie tiene como protagonista a Walter White?", 
    "respuestas":[
        "Better Call Saul",
        "Narcos",
        "Breaking Bad",
        "The Sopranos"
    ],
    "respuestaCorrecta": "Breaking Bad"
    },

    {"pregunta": "¿Quién interpretó a Jack en Titanic (1997)?", 
    "respuestas":[
        "Leonardo DiCaprio",
        "Brad Pitt",
        "Johnny Depp",
        "Tom Hanks"
    ],
    "respuestaCorrecta": "Leonardo DiCaprio"
    },

    {"pregunta": "¿Qué película ganó el Oscar a Mejor Película en 2020?", 
    "respuestas":[
        "Parasite",
        "1917",
        "Joker",
        "Once Upon a Time in Hollywood"
    ],
    "respuestaCorrecta": "Parasite"
    },

    {"pregunta": "¿Qué franquicia incluye la frase “Que la Fuerza te acompañe”", 
    "respuestas":[
        "Superman",
        "Batman",
        "Terminator",
        "Star Wars"
    ],
    "respuestaCorrecta": "Star Wars"
    },
    {
    "pregunta": "¿Qué director dirigió la trilogía original de El Señor de los Anillos?",
    "respuestas": ["James Cameron", "Christopher Nolan", "Peter Jackson", "Steven Spielberg"],
    "respuestaCorrecta": "Peter Jackson"
  },
  {
    "pregunta": "¿Qué serie está basada en los libros de George R. R. Martin?",
    "respuestas": ["The Witcher", "Game of Thrones", "Vikings", "The Crown"],
    "respuestaCorrecta": "Game of Thrones"
  },
  {
    "pregunta": "¿Qué película ganó el Oscar a Mejor Película en 1994?",
    "respuestas": ["Pulp Fiction", "Forrest Gump", "The Shawshank Redemption", "Braveheart"],
    "respuestaCorrecta": "Forrest Gump"
  },
  {
    "pregunta": "¿Quién interpretó al Joker en The Dark Knight (2008)?",
    "respuestas": ["Joaquin Phoenix", "Jared Leto", "Heath Ledger", "Jack Nicholson"],
    "respuestaCorrecta": "Heath Ledger"
  },
  {
    "pregunta": "¿Qué banda lanzó el álbum 'The Dark Side of the Moon'?",
    "respuestas": ["The Beatles", "Pink Floyd", "Led Zeppelin", "Queen"],
    "respuestaCorrecta": "Pink Floyd"
  },
  {
    "pregunta": "¿Qué plataforma produjo la serie Stranger Things?",
    "respuestas": ["HBO", "Netflix", "Amazon Prime", "Disney+"],
    "respuestaCorrecta": "Netflix"
  },
],

"deportes":[
    {"pregunta": "¿En qué país se originó el tenis moderno?", 
    "respuestas":[
        "Inglaterra",
        "Francia",
        "Estados Unidos",
        "Australia"
    ],
    "respuestaCorrecta": "Inglaterra"
    },

    {"pregunta": "¿En qué deporte se compite por el Tour de Francia?", 
    "respuestas":[
        "Ciclismo",
        "Rally Dakar",
        "Tenis",
        "Rugby"
    ],
    "respuestaCorrecta": "Ciclismo"
    },

    {"pregunta": "¿Qué país ganó el Mundial de Fútbol 2014?", 
    "respuestas":[
        "Argentina",
        "Brasil",
        "Alemania",
        "Francia"
    ],
    "respuestaCorrecta": "Alemania"
    },

    {"pregunta": "¿En qué deporte se destacó Michael Jordan?", 
    "respuestas":[
        "Fútbol",
        "Tenis",
        "Rugby",
        "Básquetbol"
    ],
    "respuestaCorrecta": "Básquetbol"
    },
    {
    "pregunta": "¿Cuántos Grand Slams componen el calendario oficial del tenis?",
    "respuestas": ["3", "4", "5", "6"],
    "respuestaCorrecta": "4"
  },
  {
    "pregunta": "¿Qué país ha ganado más Copas del Mundo de fútbol masculino?",
    "respuestas": ["Alemania", "Italia", "Brasil", "Argentina"],
    "respuestaCorrecta": "Brasil"
  },
  {
    "pregunta": "¿En qué deporte compite la NBA?",
    "respuestas": ["Béisbol", "Básquetbol", "Fútbol americano", "Hockey"],
    "respuestaCorrecta": "Básquetbol"
  },
  {
    "pregunta": "¿Cuántos sets se necesitan para ganar un partido de tenis masculino en Grand Slam?",
    "respuestas": ["2", "3", "4", "5"],
    "respuestaCorrecta": "3"
  },
  {
    "pregunta": "¿Qué piloto argentino fue cinco veces campeón mundial de Fórmula 1?",
    "respuestas": ["Carlos Reutemann", "Juan Manuel Fangio", "José Froilán González", "Esteban Tuero"],
    "respuestaCorrecta": "Juan Manuel Fangio"
  },
  {
    "pregunta": "¿En qué deporte se utiliza el término 'scrum'?",
    "respuestas": ["Hockey", "Rugby", "Fútbol americano", "Waterpolo"],
    "respuestaCorrecta": "Rugby"
  }
],

"ciencia":[
    {"pregunta": "¿Cuál es el planeta más grande del sistema solar?",
    "respuestas":["Tierra", "Júpiter", "Saturno", "Neptuno"],
    "respuestaCorrecta": "Júpiter"
    },
    {"pregunta": "¿Cuál es el símbolo químico del oro?",
    "respuestas":["Ag", "Au", "Fe", "O"],
    "respuestaCorrecta": "Au"
    },
    {"pregunta": "¿Cuántos huesos tiene un adulto humano?",
    "respuestas":["206", "208", "210", "212"],
    "respuestaCorrecta": "206"
    },
    {"pregunta": "¿Cuál es la unidad de fuerza en el Sistema Internacional?",
    "respuestas":["Joule", "Newton", "Watt", "Pascal"],
    "respuestaCorrecta": "Newton"
    },
    {"pregunta": "¿Qué gas es el más abundante en la atmósfera terrestre?",
    "respuestas":["Oxígeno", "Dióxido de carbono", "Nitrógeno", "Argón"],
    "respuestaCorrecta": "Nitrógeno"
    },
    {"pregunta": "¿Quién formuló la teoría de la relatividad general?",
    "respuestas":["Isaac Newton", "Albert Einstein", "Galileo Galilei", "Stephen Hawking"],
    "respuestaCorrecta": "Albert Einstein"
    },
    {"pregunta": "¿A cuántos kilómetros por segundo equivale aproximadamente la velocidad de la luz?",
    "respuestas":["300", "150", "450", "600"],
    "respuestaCorrecta": "300"
    },
    {"pregunta": "¿Qué planeta se conoce como el 'planeta rojo'?",
    "respuestas":["Venus", "Marte", "Mercurio", "Júpiter"],
    "respuestaCorrecta": "Marte"
    },
    {"pregunta": "¿Cuál es el elemento más abundante en el universo?",
    "respuestas":["Helio", "Carbono", "Hidrógeno", "Oxígeno"],
    "respuestaCorrecta": "Hidrógeno"
    },
    {"pregunta": "¿Qué parte de la célula contiene el material genético?",
    "respuestas":["Mitochondria", "Núcleo", "Ribosoma", "Citoplasma"],
    "respuestaCorrecta": "Núcleo"
    }
],

"geografia":[
    {"pregunta": "¿Cuál es el océano más grande del mundo?",
    "respuestas":["Atlántico", "Índico", "Pacífico", "Ártico"],
    "respuestaCorrecta": "Pacífico"
    },
    {"pregunta": "¿Qué río es el más caudaloso del mundo?",
    "respuestas":["Nilo", "Amazonas", "Yangtsé", "Misisipi"],
    "respuestaCorrecta": "Amazonas"
    },
    {"pregunta": "¿Cuál es el desierto cálido más grande del mundo?",
    "respuestas":["Gobi", "Sahara", "Kalahari", "Atacama"],
    "respuestaCorrecta": "Sahara"
    },
    {"pregunta": "¿Qué país es el más extenso del mundo?",
    "respuestas":["Canadá", "China", "Estados Unidos", "Rusia"],
    "respuestaCorrecta": "Rusia"
    },
    {"pregunta": "¿Qué país europeo tiene forma de bota?",
    "respuestas":["España", "Italia", "Grecia", "Portugal"],
    "respuestaCorrecta": "Italia"
    },
    {"pregunta": "¿Cómo se llama la línea imaginaria que divide la Tierra en hemisferio norte y sur?",
    "respuestas":["Meridiano de Greenwich", "Ecuador", "Trópico de Cáncer", "Círculo polar ártico"],
    "respuestaCorrecta": "Ecuador"
    },
    {"pregunta": "¿Cuál es el país más poblado del mundo (2024)?",
    "respuestas":["China", "India", "Estados Unidos", "Indonesia"],
    "respuestaCorrecta": "India"
    },
    {"pregunta": "¿Qué cadena montañosa incluye al Monte Everest?",
    "respuestas":["Andes", "Montañas Rocosas", "Himalaya", "Alpes"],
    "respuestaCorrecta": "Himalaya"
    },
    {"pregunta": "¿En qué continente se encuentra el desierto de Atacama?",
    "respuestas":["África", "Asia", "América del Sur", "Oceanía"],
    "respuestaCorrecta": "América del Sur"
    },
    {"pregunta": "¿Qué país tiene más zonas horarias?",
    "respuestas":["Estados Unidos", "Rusia", "Francia", "Reino Unido"],
    "respuestaCorrecta": "Francia"
    }
],

"arte":[
    {"pregunta": "¿Quién pintó la Mona Lisa?",
    "respuestas":["Vincent van Gogh", "Leonardo da Vinci", "Pablo Picasso", "Miguel Ángel"],
    "respuestaCorrecta": "Leonardo da Vinci"
    },
    {"pregunta": "¿Qué artista pintó 'La noche estrellada'?",
    "respuestas":["Claude Monet", "Vincent van Gogh", "Salvador Dalí", "Edvard Munch"],
    "respuestaCorrecta": "Vincent van Gogh"
    },
    {"pregunta": "¿Quién esculpió el David?",
    "respuestas":["Donatello", "Bernini", "Miguel Ángel", "Rodin"],
    "respuestaCorrecta": "Miguel Ángel"
    },
    {"pregunta": "¿Qué pintor cubista creó 'Guernica'?",
    "respuestas":["Georges Braque", "Pablo Picasso", "Juan Gris", "Fernand Léger"],
    "respuestaCorrecta": "Pablo Picasso"
    },
    {"pregunta": "¿A qué movimiento artístico pertenece 'El grito' de Edvard Munch?",
    "respuestas":["Impresionismo", "Expresionismo", "Surrealismo", "Cubismo"],
    "respuestaCorrecta": "Expresionismo"
    },
    {"pregunta": "¿En qué capilla se encuentra el fresco 'La creación de Adán'?",
    "respuestas":["Capilla Sixtina", "Capilla Scrovegni", "Capilla Brancacci", "Capilla Palatina"],
    "respuestaCorrecta": "Capilla Sixtina"
    },
    {"pregunta": "¿Qué técnica usa pigmentos suspendidos en agua sobre yeso húmedo?",
    "respuestas":["Óleo", "Témpera", "Fresco", "Acuarela"],
    "respuestaCorrecta": "Fresco"
    },
    {"pregunta": "¿Quién pintó 'Las meninas'?",
    "respuestas":["El Greco", "Velázquez", "Goya", "Murillo"],
    "respuestaCorrecta": "Velázquez"
    },
    {"pregunta": "¿Qué movimiento artístico se caracteriza por el uso de formas geométricas y colores primarios?",
    "respuestas":["Futurismo", "Neoplasticismo", "Dadaísmo", "Fauvismo"],
    "respuestaCorrecta": "Neoplasticismo"
    },
    {"pregunta": "¿En qué museo se encuentra 'La persistencia de la memoria' de Dalí?",
    "respuestas":["Museo del Prado", "MoMA", "Museo Dalí", "Centre Pompidou"],
    "respuestaCorrecta": "MoMA"
    }
],

"tecnologia":[
    {"pregunta": "¿Quién fue el cofundador de Apple junto a Steve Jobs?",
    "respuestas":["Bill Gates", "Steve Wozniak", "Paul Allen", "Larry Page"],
    "respuestaCorrecta": "Steve Wozniak"
    },
    {"pregunta": "¿Qué significan las siglas WWW?",
    "respuestas":["World Wide Web", "Web World Wide", "Wide World Web", "World Web Wide"],
    "respuestaCorrecta": "World Wide Web"
    },
    {"pregunta": "¿Qué empresa desarrolló el sistema operativo Windows?",
    "respuestas":["Apple", "IBM", "Microsoft", "Google"],
    "respuestaCorrecta": "Microsoft"
    },
    {"pregunta": "¿En qué año se lanzó el primer iPhone?",
    "respuestas":["2005", "2007", "2009", "2010"],
    "respuestaCorrecta": "2007"
    },
    {"pregunta": "¿Qué significan las siglas CPU?",
    "respuestas":["Central Processing Unit", "Computer Personal Unit", "Central Program Unit", "Core Processing Unit"],
    "respuestaCorrecta": "Central Processing Unit"
    },
    {"pregunta": "¿Quién fundó Facebook?",
    "respuestas":["Jack Dorsey", "Mark Zuckerberg", "Elon Musk", "Jeff Bezos"],
    "respuestaCorrecta": "Mark Zuckerberg"
    },
    {"pregunta": "¿Qué empresa desarrolla el sistema operativo Android?",
    "respuestas":["Apple", "Microsoft", "Google", "Samsung"],
    "respuestaCorrecta": "Google"
    },
    {"pregunta": "¿Cuál fue el primer lenguaje de programación de alto nivel?",
    "respuestas":["Fortran", "COBOL", "BASIC", "C"],
    "respuestaCorrecta": "Fortran"
    },
    {"pregunta": "¿Qué protocolo se usa para enviar correos electrónicos?",
    "respuestas":["HTTP", "FTP", "SMTP", "SSH"],
    "respuestaCorrecta": "SMTP"
    },
    {"pregunta": "¿Qué significa 'open source' en español?",
    "respuestas":["Código abierto", "Código libre", "Software gratis", "Código público"],
    "respuestaCorrecta": "Código abierto"
    }
],

"animales":[
    {"pregunta": "¿Cuál es el animal terrestre más grande?",
    "respuestas":["Rinoceronte", "Hipopótamo", "Elefante africano", "Jirafa"],
    "respuestaCorrecta": "Elefante africano"
    },
    {"pregunta": "¿Qué animal es el más rápido en tierra?",
    "respuestas":["Leopardo", "Guepardo", "León", "Antílope"],
    "respuestaCorrecta": "Guepardo"
    },
    {"pregunta": "¿Cuántas patas tiene una araña?",
    "respuestas":["6", "8", "10", "12"],
    "respuestaCorrecta": "8"
    },
    {"pregunta": "¿Qué mamífero vuela?",
    "respuestas":["Ardilla voladora", "Murciélago", "Colugo", "Petauro"],
    "respuestaCorrecta": "Murciélago"
    },
    {"pregunta": "¿Cuántos corazones tiene un pulpo?",
    "respuestas":["1", "2", "3", "4"],
    "respuestaCorrecta": "3"
    },
    {"pregunta": "¿Qué ave antártica no vuela pero nada muy bien?",
    "respuestas":["Albatros", "Petrel", "Pingüino", "Cormorán"],
    "respuestaCorrecta": "Pingüino"
    },
    {"pregunta": "¿Qué animal tiene la mordida más fuerte?",
    "respuestas":["León", "Tiburón blanco", "Cocodrilo", "Hipopótamo"],
    "respuestaCorrecta": "Cocodrilo"
    },
    {"pregunta": "¿Cuál es el único mamífero que pone huevos?",
    "respuestas":["Ornitorrinco", "Equidna", "Ambos son correctos", "Ninguno"],
    "respuestaCorrecta": "Ambos son correctos"
    },
    {"pregunta": "¿Qué insecto vive en colonias con una reina?",
    "respuestas":["Mariposa", "Abeja", "Escarabajo", "Mosca"],
    "respuestaCorrecta": "Abeja"
    },
    {"pregunta": "¿Qué animal cambia de color para camuflarse?",
    "respuestas":["Canguro", "Camaleón", "Camello", "Castor"],
    "respuestaCorrecta": "Camaleón"
    }
]
}

