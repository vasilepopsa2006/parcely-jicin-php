<?php

// Jazyk odpovědi: ?lang=en vrátí angličtinu, jinak je všechno česky
function jeAnglicky(): bool
{
    return ($_GET['lang'] ?? '') === 'en';
}

// Vybere text podle jazyka požadavku
function text(string $cesky, string $anglicky): string
{
    return jeAnglicky() ? $anglicky : $cesky;
}
