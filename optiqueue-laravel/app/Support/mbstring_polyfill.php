<?php

if (! function_exists('mb_split')) {
    function mb_split(string $pattern, string $string, int $limit = -1): array|false
    {
        $delimiter = '/';
        $escapedPattern = str_replace($delimiter, '\\'.$delimiter, $pattern);
        $regex = $delimiter.$escapedPattern.$delimiter.'u';

        return preg_split($regex, $string, $limit, PREG_SPLIT_NO_EMPTY);
    }
}

if (! function_exists('mb_strimwidth')) {
    function mb_strimwidth($string, $start, $width, $trim_marker = '', $encoding = null)
    {
        if ($encoding === null) {
            $encoding = mb_internal_encoding();
        }

        $string = mb_substr($string, $start, null, $encoding);
        $w = mb_strwidth($string, $encoding);

        if ($w <= $width) {
            return $string;
        }

        $marker_width = mb_strwidth($trim_marker, $encoding);
        $desired_width = $width - $marker_width;

        if ($desired_width < 0) {
            return '';
        }

        $len = mb_strlen($string, $encoding);
        $cutoff = 0;
        $current_width = 0;

        for ($i = 0; $i < $len; $i++) {
            $char = mb_substr($string, $i, 1, $encoding);
            $char_width = mb_strwidth($char, $encoding);
            if ($current_width + $char_width > $desired_width) {
                break;
            }
            $current_width += $char_width;
            $cutoff++;
        }

        return mb_substr($string, 0, $cutoff, $encoding) . $trim_marker;
    }
}

