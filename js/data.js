export async function loadData() {

    const parseDate = d3.timeParse("%Y-%m-%d");


    const diary = await d3.csv("./data/diary.csv", d => ({
        tmdb_id: Number(d.tmdb_id),
        watched_date: parseDate(d.watched_date),
        rating: Number(d.rating)
    }));


    const films = await d3.json("./data/films.json");


    const filmsById = d3.index(films, d => d.tmdb_id);

    const diaryWithGenres = diary.map(d => ({
        ...d,
        genres: filmsById.get(d.tmdb_id).genres
    }));

    return { diary: diaryWithGenres, films, filmsById };

}


export function getGenreData(diary, topGenres, selectedGenre) {


    const selectedViewings = diary.filter(d =>
        d.genres.includes(selectedGenre)
    );


    const exclusiveViewings = selectedViewings.filter(d =>
        d.genres.length === 1
    );


    const otherGenres = topGenres.filter(genre =>
        genre !== selectedGenre
    );

    const overlaps = otherGenres.map(genre => ({
        genre: genre,
        viewings: selectedViewings.filter(d =>
            d.genres.includes(genre)
        )
    }));


    const populations = [
        {
            genre: "All films",
            label: "All films",
            viewings: diary
        },
        {
            genre: "All",
            label: `All ${selectedGenre} films`,
            viewings: selectedViewings
        },
        {
            genre: selectedGenre,
            label: `${selectedGenre} only`,
            viewings: exclusiveViewings
        },
        ...overlaps.map(d => ({
            ...d,
            label: `${selectedGenre} + ${d.genre}`
        }))
    ];


    const bubbles = populations
        .filter(d => d.viewings.length > 0)
        .map(({genre, label, viewings}) => ({
            genre: genre,
            label: label,
            count: viewings.length,
            meanRating: d3.mean(viewings, d => d.rating)
        }));


    bubbles.sort((a, b) => b.count - a.count);

    return { selectedViewings, overlaps, bubbles };

}