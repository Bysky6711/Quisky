# Panel quizu sylwestrowego

Gra obrazkowa z panelem prowadzącego na laptopie i osobnym widokiem dla telewizora. Frontend działa jako statyczna strona na GitHub Pages. Serwer Node.js z Socket.IO obsługuje jedną wspólną grę i timer.

## Funkcje

- Jedna rozgrywka może działać naraz na serwerze; prowadzący wybiera jedną kategorię z 15 dostępnych.
- Z kategorii losuje się pięć dużych kafelków z pytaniami. Wynik gracza to liczba poprawnych odpowiedzi.
- Prowadzący dodaje uczestników, reguluje timer, pokazuje odpowiedź i zalicza ją wybranemu graczowi.
- Widok telewizora otwiera się pod przyciskiem „Otwórz ekran TV” bez kodu; synchronizacja działa w czasie rzeczywistym.
- Przycisk cofania cofa ostatnią zaliczoną odpowiedź.
- Zdjęcia pochodzą z folderu Zdjęcia; autorzy, źródła oraz licencje są w pliku attribution.csv.

## Uruchomienie lokalne

Wymagany jest Node.js 20.19 lub nowszy.

1. Zainstaluj zależności poleceniem npm install.
2. Uruchom npm run dev:all.
3. Otwórz adres wyświetlony przez Vite, zwykle http://localhost:5173.

Vite przekazuje lokalne połączenie Socket.IO do serwera na porcie 3001. Aplikacja i serwer muszą działać równocześnie.

## GitHub Pages i Socket.IO

GitHub Pages publikuje frontend. Serwer Node.js potrzebuje osobnego hostingu.

1. Wdróż repozytorium jako Web Service na Renderze. Plik render.yaml zawiera ustawienia usługi. Może być potrzebne zatwierdzenie darmowego planu.
2. Skopiuj publiczny adres usługi Render, np. https://sylwestrowy-quiz-socket.onrender.com.
3. W repozytorium GitHub otwórz **Settings → Secrets and variables → Actions → Variables** i dodaj VITE_SOCKET_URL z tym adresem.
4. W **Settings → Pages → Build and deployment** wybierz **GitHub Actions**.
5. Wypchnij zmianę na gałąź main lub master. Workflow zbuduje stronę i opublikuje ją na Pages.

Adres backendu powinien zaczynać się od https://. Domyślna konfiguracja dopuszcza połączenia z dowolnej domeny. Jeśli chcesz je ograniczyć, ustaw opcjonalną zmienną ALLOWED_ORIGINS na adres swojej strony GitHub Pages.

Darmowa usługa Render może usypiać po bezczynności. Otwórz grę przed rozpoczęciem zabawy i odczekaj, aż serwer odpowie. Stan gry jest trzymany w pamięci serwera, więc jego restart kończy bieżącą sesję.

## Zasoby

- Zdjęcia/attribution.csv zawiera źródło, autora i licencję każdej grafiki.
- Zdjęcia/CZYTAJ_MNIE.txt opisuje pochodzenie zestawu.
- Katalog Zdjęcia jest dołączany do zbudowanej strony przez Vite.
