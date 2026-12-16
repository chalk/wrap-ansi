/* eslint-disable node-test/no-conditional-assertion -- The wrapping tests are table-driven: each case must assert inside its loop so a wrap is only counted as correct when the individual conditions hold. */
/* eslint-disable unicorn/max-nested-calls -- The expectations build expected output from nested calls (assert, stripAnsi, split, every) which is the clearest way to express the wrapped shape. */
import test from 'node:test';
import assert from 'node:assert/strict';
import chalk from 'chalk';
import hasAnsi from 'has-ansi';
import stripAnsi from 'strip-ansi';
import stringWidth from 'string-width';
import wrapAnsi from './index.js';

chalk.level = 1;

// When "hard" is false

const fixture = 'The quick brown ' + chalk.red('fox jumped over ') + 'the lazy ' + chalk.green('dog and then ran away with the unicorn.');
const fixture2 = '12345678\n901234567890';
const fixture3 = '12345678\n901234567890 12345';
const fixture4 = '12345678\n';
const fixture5 = '12345678\n ';

test('wraps string at 20 characters', () => {
	const result = wrapAnsi(fixture, 20);

	assert.equal(result, 'The quick brown \u{1B}[31mfox\u{1B}[39m\n\u{1B}[31mjumped over \u{1B}[39mthe lazy\n\u{1B}[32mdog and then ran\u{1B}[39m\n\u{1B}[32maway with the\u{1B}[39m\n\u{1B}[32municorn.\u{1B}[39m');
	assert.ok(stripAnsi(result).split('\n').every(line => line.length <= 20));
});

test('wraps string at 30 characters', () => {
	const result = wrapAnsi(fixture, 30);

	assert.equal(result, 'The quick brown \u{1B}[31mfox jumped\u{1B}[39m\n\u{1B}[31mover \u{1B}[39mthe lazy \u{1B}[32mdog and then ran\u{1B}[39m\n\u{1B}[32maway with the unicorn.\u{1B}[39m');
	assert.ok(stripAnsi(result).split('\n').every(line => line.length <= 30));
});

test('does not break strings longer than "cols" characters', () => {
	const result = wrapAnsi(fixture, 5, {hard: false});

	assert.equal(result, 'The\nquick\nbrown\n\u{1B}[31mfox\u{1B}[39m\n\u{1B}[31mjumped\u{1B}[39m\n\u{1B}[31mover\u{1B}[39m\n\u{1B}[39mthe\nlazy\n\u{1B}[32mdog\u{1B}[39m\n\u{1B}[32mand\u{1B}[39m\n\u{1B}[32mthen\u{1B}[39m\n\u{1B}[32mran\u{1B}[39m\n\u{1B}[32maway\u{1B}[39m\n\u{1B}[32mwith\u{1B}[39m\n\u{1B}[32mthe\u{1B}[39m\n\u{1B}[32municorn.\u{1B}[39m');
	assert.ok(stripAnsi(result).split('\n').some(line => line.length > 5));
});

test('handles colored string that wraps on to multiple lines', () => {
	const result = wrapAnsi(chalk.green('hello world') + ' hey!', 5, {hard: false});
	const lines = result.split('\n');
	assert.ok(hasAnsi(lines[0]));
	assert.ok(hasAnsi(lines[1]));
	assert.ok(!hasAnsi(lines[2]));
});

test('does not prepend newline if first string is greater than "cols"', () => {
	const result = wrapAnsi(chalk.green('hello') + '-world', 5, {hard: false});
	assert.equal(result.split('\n').length, 1);
});

// When "hard" is true

test('breaks strings longer than "cols" characters', () => {
	const result = wrapAnsi(fixture, 5, {hard: true});

	assert.equal(result, 'The\nquick\nbrown\n\u{1B}[31mfox j\u{1B}[39m\n\u{1B}[31mumped\u{1B}[39m\n\u{1B}[31mover\u{1B}[39m\n\u{1B}[39mthe\nlazy\n\u{1B}[32mdog\u{1B}[39m\n\u{1B}[32mand\u{1B}[39m\n\u{1B}[32mthen\u{1B}[39m\n\u{1B}[32mran\u{1B}[39m\n\u{1B}[32maway\u{1B}[39m\n\u{1B}[32mwith\u{1B}[39m\n\u{1B}[32mthe\u{1B}[39m\n\u{1B}[32munico\u{1B}[39m\n\u{1B}[32mrn.\u{1B}[39m');
	assert.ok(stripAnsi(result).split('\n').every(line => line.length <= 5));
});

test('removes last row if it contained only ansi escape codes', () => {
	const result = wrapAnsi(chalk.green('helloworld'), 2, {hard: true});
	assert.ok(stripAnsi(result).split('\n').every(x => x.length === 2));
});

test('does not prepend newline if first word is split', () => {
	const result = wrapAnsi(chalk.green('hello') + 'world', 5, {hard: true});
	assert.equal(result.split('\n').length, 2);
});

test('takes into account line returns inside input', () => {
	assert.equal(wrapAnsi(fixture2, 10, {hard: true}), '12345678\n9012345678\n90');
});

test('word wrapping', () => {
	assert.equal(wrapAnsi(fixture3, 15), '12345678\n901234567890\n12345');
});

test('does not pre-wrap long words when hard wrapping with wordWrap false', () => {
	const defaultResult = wrapAnsi('hi, this https://IsAReallyLongWordButIDoNotKnowHowItShouldBehave.com', 32, {hard: true});
	assert.equal(defaultResult, 'hi, this\nhttps://IsAReallyLongWordButIDoN\notKnowHowItShouldBehave.com');

	const result = wrapAnsi('hi, this https://IsAReallyLongWordButIDoNotKnowHowItShouldBehave.com', 32, {hard: true, wordWrap: false});
	assert.equal(result, 'hi, this https://IsAReallyLongWo\nrdButIDoNotKnowHowItShouldBehave\n.com');

	const result2 = wrapAnsi('hi, this IsAReallyLongWordButIDoNotKnowHowItShouldBehave', 32, {hard: true, wordWrap: false});
	assert.equal(result2, 'hi, this IsAReallyLongWordButIDo\nNotKnowHowItShouldBehave');
});

test('no word-wrapping', () => {
	const result = wrapAnsi(fixture3, 15, {wordWrap: false});
	assert.equal(result, '12345678\n901234567890 12\n345');

	const result2 = wrapAnsi(fixture3, 5, {wordWrap: false});
	assert.equal(result2, '12345\n678\n90123\n45678\n90 12\n345');

	const result3 = wrapAnsi(fixture5, 5, {wordWrap: false});
	assert.equal(result3, '12345\n678\n');

	const result4 = wrapAnsi(fixture, 5, {wordWrap: false});
	assert.equal(result4, 'The q\nuick\nbrown\n\u{1B}[31mfox j\u{1B}[39m\n\u{1B}[31mumped\u{1B}[39m\n\u{1B}[31mover\u{1B}[39m\n\u{1B}[39mthe l\nazy \u{1B}[32md\u{1B}[39m\n\u{1B}[32mog an\u{1B}[39m\n\u{1B}[32md the\u{1B}[39m\n\u{1B}[32mn ran\u{1B}[39m\n\u{1B}[32maway\u{1B}[39m\n\u{1B}[32mwith\u{1B}[39m\n\u{1B}[32mthe u\u{1B}[39m\n\u{1B}[32mnicor\u{1B}[39m\n\u{1B}[32mn.\u{1B}[39m');
});

test('no word-wrapping and no trimming', () => {
	const result = wrapAnsi(fixture3, 13, {wordWrap: false, trim: false});
	assert.equal(result, '12345678\n901234567890 \n12345');

	const result2 = wrapAnsi(fixture4, 5, {wordWrap: false, trim: false});
	assert.equal(result2, '12345\n678\n');

	const result3 = wrapAnsi(fixture5, 5, {wordWrap: false, trim: false});
	assert.equal(result3, '12345\n678\n ');

	const result4 = wrapAnsi(fixture, 5, {wordWrap: false, trim: false});
	assert.equal(result4, 'The q\nuick \nbrown\n \u{1B}[31mfox \u{1B}[39m\n\u{1B}[31mjumpe\u{1B}[39m\n\u{1B}[31md ove\u{1B}[39m\n\u{1B}[31mr \u{1B}[39mthe\n lazy\n \u{1B}[32mdog \u{1B}[39m\n\u{1B}[32mand t\u{1B}[39m\n\u{1B}[32mhen r\u{1B}[39m\n\u{1B}[32man aw\u{1B}[39m\n\u{1B}[32may wi\u{1B}[39m\n\u{1B}[32mth th\u{1B}[39m\n\u{1B}[32me uni\u{1B}[39m\n\u{1B}[32mcorn.\u{1B}[39m');
});

test('supports fullwidth characters', () => {
	assert.equal(wrapAnsi('안녕하세', 4, {hard: true}), '안녕\n하세');
});

test('supports unicode surrogate pairs', () => {
	assert.equal(wrapAnsi('a\u{1F200}bc', 2, {hard: true}), 'a\n\u{1F200}\nbc');
	assert.equal(wrapAnsi('a\u{1F200}bc\u{1F200}d\u{1F200}', 2, {hard: true}), 'a\n\u{1F200}\nbc\n\u{1F200}\nd\n\u{1F200}');
});

test('does not split multi-codepoint grapheme clusters across lines', () => {
	// ZWJ family emoji (7 codepoints, width 2)
	assert.equal(wrapAnsi('a👨‍👩‍👧‍👦b', 2, {hard: true}), 'a\n👨‍👩‍👧‍👦\nb');

	// Flag emoji (2 regional indicators, width 2)
	assert.equal(wrapAnsi('a🇺🇸b', 2, {hard: true}), 'a\n🇺🇸\nb');

	// Skin tone modifier (2 codepoints, width 2)
	assert.equal(wrapAnsi('a👋🏽b', 2, {hard: true}), 'a\n👋🏽\nb');

	// Tamil combining character (2 codepoints, width 2)
	assert.equal(wrapAnsi('நிநி', 1, {hard: true}), 'நி\nநி');

	// Multiple grapheme clusters fitting on one line
	assert.equal(wrapAnsi('🇺🇸🇬🇧', 4, {hard: true}), '🇺🇸🇬🇧');
	assert.equal(wrapAnsi('🇺🇸🇬🇧', 3, {hard: true}), '🇺🇸\n🇬🇧');

	// Grapheme cluster at exact column boundary
	assert.equal(wrapAnsi('ab👨‍👩‍👧‍👦cd', 4, {hard: true}), 'ab👨‍👩‍👧‍👦\ncd');
	assert.equal(wrapAnsi('ab🇺🇸cd', 4, {hard: true}), 'ab🇺🇸\ncd');

	// Soft wrapping does not split grapheme clusters
	assert.equal(wrapAnsi('test 👨‍👩‍👧‍👦', 4), 'test\n👨‍👩‍👧‍👦');

	// Colored grapheme clusters preserve ANSI codes across wraps
	assert.equal(stripAnsi(wrapAnsi(chalk.red('a👨‍👩‍👧‍👦b'), 2, {hard: true})), 'a\n👨‍👩‍👧‍👦\nb');
});

test('#23, properly wraps whitespace with no trimming', () => {
	assert.equal(wrapAnsi(' '.repeat(3), 2, {trim: false}), '  \n ');
	assert.equal(wrapAnsi(' '.repeat(3), 2, {trim: false, hard: true}), '  \n ');
});

test('#24, trims leading and trailing whitespace only on actual wrapped lines and only with trimming', () => {
	assert.equal(wrapAnsi('   foo   bar   ', 3), 'foo\nbar');
	assert.equal(wrapAnsi('   foo   bar   ', 6), 'foo\nbar');
	assert.equal(wrapAnsi('   foo   bar   ', 42), 'foo   bar');
	assert.equal(wrapAnsi('   foo   bar   ', 42, {trim: false}), '   foo   bar   ');
});

test('#24, trims leading and trailing whitespace inside a color block only on actual wrapped lines and only with trimming', () => {
	assert.equal(wrapAnsi(chalk.blue('   foo   bar   '), 6), chalk.blue('foo\nbar'));
	assert.equal(wrapAnsi(chalk.blue('   foo   bar   '), 42), chalk.blue('foo   bar'));
	assert.equal(wrapAnsi(chalk.blue('   foo   bar   '), 42, {trim: false}), chalk.blue('   foo   bar   '));
});

test('#25, properly wraps whitespace between words with no trimming', () => {
	assert.equal(wrapAnsi('foo bar', 3), 'foo\nbar');
	assert.equal(wrapAnsi('foo bar', 3, {hard: true}), 'foo\nbar');
	assert.equal(wrapAnsi('foo bar', 3, {trim: false}), 'foo\n \nbar');
	assert.equal(wrapAnsi('foo bar', 3, {trim: false, hard: true}), 'foo\n \nbar');
});

test('#26, does not multiply leading spaces with no trimming', () => {
	assert.equal(wrapAnsi(' a ', 10, {trim: false}), ' a ');
	assert.equal(wrapAnsi('   a ', 10, {trim: false}), '   a ');
});

test('#27, does not remove spaces in line with ansi escapes when no trimming', () => {
	assert.equal(wrapAnsi(chalk.bgGreen(` ${chalk.black('OK')} `), 100, {trim: false}), chalk.bgGreen(` ${chalk.black('OK')} `));
	assert.equal(wrapAnsi(chalk.bgGreen(`  ${chalk.black('OK')} `), 100, {trim: false}), chalk.bgGreen(`  ${chalk.black('OK')} `));
	assert.equal(wrapAnsi(chalk.bgGreen(' hello '), 10, {hard: true, trim: false}), chalk.bgGreen(' hello '));
});

test('#43, preserves nested foreground and background styles on every wrapped line', () => {
	const result = wrapAnsi(chalk.bgGreen.black('test'), 2, {hard: true, trim: false, wordWrap: false});
	assert.equal(result, '\u{1B}[42m\u{1B}[30mte\u{1B}[39m\u{1B}[49m\n\u{1B}[42m\u{1B}[30mst\u{1B}[39m\u{1B}[49m');
});

test('#43, preserves stacked modifiers and colors on every wrapped line', () => {
	const result = wrapAnsi(chalk.blue.bold('test'), 2, {hard: true, trim: false, wordWrap: false});
	assert.equal(result, '\u{1B}[34m\u{1B}[1mte\u{1B}[22m\u{1B}[39m\n\u{1B}[34m\u{1B}[1mst\u{1B}[22m\u{1B}[39m');
});

test('#43, preserves combined SGR parameters across wrapped lines', () => {
	const input = '\u{1B}[1;34mtest\u{1B}[39;22m';
	const result = wrapAnsi(input, 2, {hard: true, trim: false, wordWrap: false});
	assert.equal(result, '\u{1B}[1;34mte\u{1B}[39m\u{1B}[22m\n\u{1B}[1m\u{1B}[34mst\u{1B}[39;22m');
});

test('#43, preserves truecolor foreground and background styles on every wrapped line', () => {
	const input = '\u{1B}[48;2;255;0;0m\u{1B}[38;2;0;0;0mtest\u{1B}[39m\u{1B}[49m';
	const result = wrapAnsi(input, 2, {hard: true, trim: false, wordWrap: false});
	assert.equal(result, '\u{1B}[48;2;255;0;0m\u{1B}[38;2;0;0;0mte\u{1B}[39m\u{1B}[49m\n\u{1B}[48;2;255;0;0m\u{1B}[38;2;0;0;0mst\u{1B}[39m\u{1B}[49m');
});

test('#43, preserves colon-delimited RGB styles on every wrapped line', () => {
	const input = '\u{1B}[38:2::255:0:0mabcdefghij\u{1B}[39m';
	const result = wrapAnsi(input, 5, {hard: true});
	assert.equal(result, '\u{1B}[38:2::255:0:0mabcde\u{1B}[39m\n\u{1B}[38:2::255:0:0mfghij\u{1B}[39m');

	const mixedResult = wrapAnsi('\u{1B}[1;38:5:196mabcdefghij\u{1B}[0m', 5, {hard: true});
	assert.equal(mixedResult, '\u{1B}[1;38:5:196mabcde\u{1B}[39m\u{1B}[22m\n\u{1B}[1m\u{1B}[38:5:196mfghij\u{1B}[0m');
});

test('#43, does not treat malformed extended color parameters as modifiers', () => {
	const malformedForeground = wrapAnsi('\u{1B}[38;2;255mab\u{1B}[0m', 1, {hard: true, trim: false, wordWrap: false});
	const malformedBackground = wrapAnsi('\u{1B}[48;5mab\u{1B}[0m', 1, {hard: true, trim: false, wordWrap: false});
	assert.equal(malformedForeground, '\u{1B}[38;2;255ma\nb\u{1B}[0m');
	assert.equal(malformedBackground, '\u{1B}[48;5ma\nb\u{1B}[0m');
});

test('#43, tracks a parameter that follows an extended color in the same sequence', () => {
	const after256 = wrapAnsi('\u{1B}[38;5;196;1mabcdefghij\u{1B}[39m\u{1B}[22m', 5, {hard: true});
	const afterRgb = wrapAnsi('\u{1B}[38;2;255;0;0;1mabcdefghij\u{1B}[39m\u{1B}[22m', 5, {hard: true});
	assert.equal(after256, '\u{1B}[38;5;196;1mabcde\u{1B}[22m\u{1B}[39m\n\u{1B}[38;5;196m\u{1B}[1mfghij\u{1B}[39m\u{1B}[22m');
	assert.equal(afterRgb, '\u{1B}[38;2;255;0;0;1mabcde\u{1B}[22m\u{1B}[39m\n\u{1B}[38;2;255;0;0m\u{1B}[1mfghij\u{1B}[39m\u{1B}[22m');
});

test('does not treat zero-argument semicolon color modes as colors', () => {
	for (const mode of [0, 1]) {
		const result = wrapAnsi(`\u{1B}[38;${mode}mabcdefghij\u{1B}[39m`, 5, {hard: true});
		assert.equal(result, `\u{1B}[38;${mode}mabcde\nfghij\u{1B}[39m`);
	}
});

test('#43, treats omitted SGR params as reset', () => {
	const colorThenReset = wrapAnsi('\u{1B}[31;mab\u{1B}[0m', 1, {hard: true, trim: false, wordWrap: false});
	const boldResetThenColor = wrapAnsi('\u{1B}[1;;31mab\u{1B}[0m', 1, {hard: true, trim: false, wordWrap: false});
	assert.equal(colorThenReset, '\u{1B}[31;ma\nb\u{1B}[0m');
	assert.equal(boldResetThenColor, '\u{1B}[1;;31ma\u{1B}[39m\n\u{1B}[31mb\u{1B}[0m');
});

test('#43, preserves C1 CSI SGR styles across wrapped lines', () => {
	const result = wrapAnsi('\u{9B}1;34mtest\u{9B}39;22m', 2, {hard: true, trim: false, wordWrap: false});
	assert.equal(result, '\u{9B}1;34mte\u{1B}[39m\u{1B}[22m\n\u{1B}[1m\u{1B}[34mst\u{9B}39;22m');
});

test('#43, preserves underline color SGR styles across wrapped lines', () => {
	const result = wrapAnsi('\u{1B}[58;5;196mtest\u{1B}[59m', 2, {hard: true, trim: false, wordWrap: false});
	assert.equal(result, '\u{1B}[58;5;196mte\u{1B}[59m\n\u{1B}[58;5;196mst\u{1B}[59m');
});

test('#43, preserves bold and dim styles across wrapped lines', () => {
	const result = wrapAnsi('\u{1B}[1m\u{1B}[2mtest\u{1B}[22m', 2, {hard: true, trim: false, wordWrap: false});
	assert.equal(result, '\u{1B}[1m\u{1B}[2mte\u{1B}[22m\u{1B}[22m\n\u{1B}[1m\u{1B}[2mst\u{1B}[22m');
});

test('#43, clears both bold and dim when reset 22 appears at wrapped line start', () => {
	const result = wrapAnsi('\u{1B}[1m\u{1B}[2mab\u{1B}[22mcd', 1, {hard: true, trim: false, wordWrap: false});
	assert.equal(result, '\u{1B}[1m\u{1B}[2ma\u{1B}[22m\u{1B}[22m\n\u{1B}[1m\u{1B}[2mb\u{1B}[22m\u{1B}[22m\n\u{1B}[22mc\nd');
});

test('#43, does not reopen styles that are reset by a combined SGR sequence at wrapped line start', () => {
	const result = wrapAnsi('\u{1B}[1;2;31mab\u{1B}[22;39mcd', 1, {hard: true, trim: false, wordWrap: false});
	assert.equal(result, '\u{1B}[1;2;31ma\u{1B}[39m\u{1B}[22m\u{1B}[22m\n\u{1B}[1m\u{1B}[2m\u{1B}[31mb\u{1B}[39m\u{1B}[22m\u{1B}[22m\n\u{1B}[22;39mc\nd');
});

test('#43, handles C1 SGR reset at wrapped line start for stacked modifiers', () => {
	const result = wrapAnsi('\u{9B}1m\u{9B}2mab\u{9B}22mcd', 1, {hard: true, trim: false, wordWrap: false});
	assert.equal(result, '\u{9B}1m\u{9B}2ma\u{1B}[22m\u{1B}[22m\n\u{1B}[1m\u{1B}[2mb\u{1B}[22m\u{1B}[22m\n\u{9B}22mc\nd');
});

test('#43, does not duplicate reopen output when the same modifier is applied repeatedly', () => {
	const result = wrapAnsi('\u{1B}[1m\u{1B}[1mtest\u{1B}[22m', 2, {hard: true, trim: false, wordWrap: false});
	assert.equal(result, '\u{1B}[1m\u{1B}[1mte\u{1B}[22m\n\u{1B}[1mst\u{1B}[22m');
});

test('#43, does not reopen modifiers that are immediately reset at wrapped line start', () => {
	const result = wrapAnsi('\u{1B}[1mab\u{1B}[22mcd', 1, {hard: true, trim: false, wordWrap: false});
	assert.equal(result, '\u{1B}[1ma\u{1B}[22m\n\u{1B}[1mb\u{1B}[22m\n\u{1B}[22mc\nd');
});

test('#43, does not reopen colors that are immediately reset at wrapped line start', () => {
	const result = wrapAnsi('\u{1B}[31mab\u{1B}[39mcd', 1, {hard: true, trim: false, wordWrap: false});
	assert.equal(result, '\u{1B}[31ma\u{1B}[39m\n\u{1B}[31mb\u{1B}[39m\n\u{1B}[39mc\nd');
});

test('#43, does not reopen background when reset at wrapped line start while preserving foreground', () => {
	const result = wrapAnsi('\u{1B}[31m\u{1B}[42mab\u{1B}[49mcd', 1, {hard: true, trim: false, wordWrap: false});
	assert.equal(result, '\u{1B}[31m\u{1B}[42ma\u{1B}[49m\u{1B}[39m\n\u{1B}[31m\u{1B}[42mb\u{1B}[49m\u{1B}[39m\n\u{1B}[31m\u{1B}[49mc\u{1B}[39m\n\u{1B}[31md');
});

test('#43, does not reopen non-22 modifiers that are immediately reset at wrapped line start', () => {
	const result = wrapAnsi('\u{1B}[9mab\u{1B}[29mcd', 1, {hard: true, trim: false, wordWrap: false});
	assert.equal(result, '\u{1B}[9ma\u{1B}[29m\n\u{1B}[9mb\u{1B}[29m\n\u{1B}[29mc\nd');
});

test('#43, does not reopen styles reset after a leading hyperlink escape at wrapped line start', () => {
	const belResult = wrapAnsi('\u{1B}[31mab\u{1B}]8;;https://example.com\u{7}\u{1B}[39mc\u{1B}]8;;\u{7}', 1, {hard: true, trim: false, wordWrap: false});
	const stResult = wrapAnsi('\u{1B}[31mab\u{1B}]8;;https://example.com\u{1B}\\\u{1B}[39mc\u{1B}]8;;\u{1B}\\', 1, {hard: true, trim: false, wordWrap: false});
	assert.equal(belResult, '\u{1B}[31ma\u{1B}[39m\n\u{1B}[31mb\u{1B}[39m\n\u{1B}]8;;https://example.com\u{7}\u{1B}[39mc\u{1B}]8;;\u{7}');
	assert.equal(stResult, '\u{1B}[31ma\u{1B}[39m\n\u{1B}[31mb\u{1B}[39m\n\u{1B}]8;;https://example.com\u{1B}\\\u{1B}[39mc\u{1B}]8;;\u{1B}\\');
});

test('#43, does not reopen styles when a full reset is immediately applied at wrapped line start', () => {
	const result = wrapAnsi('\u{1B}[31;1mab\u{1B}[0mcd', 1, {hard: true, trim: false, wordWrap: false});
	assert.equal(result, '\u{1B}[31;1ma\u{1B}[22m\u{1B}[39m\n\u{1B}[31m\u{1B}[1mb\u{1B}[22m\u{1B}[39m\n\u{1B}[0mc\nd');
});

test('#35, wraps hyperlinks, preserving clickability in supporting terminals', () => {
	const result1 = wrapAnsi('Check out \u{1B}]8;;https://www.example.com\u{7}my website\u{1B}]8;;\u{7}, it is \u{1B}]8;;https://www.example.com\u{7}supercalifragilisticexpialidocious\u{1B}]8;;\u{7}.', 16, {hard: true});
	assert.equal(result1, 'Check out \u{1B}]8;;https://www.example.com\u{7}my\u{1B}]8;;\u{7}\n\u{1B}]8;;https://www.example.com\u{7}website\u{1B}]8;;\u{7}, it is\n\u{1B}]8;;https://www.example.com\u{7}supercalifragili\u{1B}]8;;\u{7}\n\u{1B}]8;;https://www.example.com\u{7}sticexpialidocio\u{1B}]8;;\u{7}\n\u{1B}]8;;https://www.example.com\u{7}us\u{1B}]8;;\u{7}.');

	const result2 = wrapAnsi(`Check out \u{1B}]8;;https://www.example.com\u{7}my \u{1F200} ${chalk.bgGreen('website')}\u{1B}]8;;\u{7}, it ${chalk.bgRed('is \u{1B}]8;;https://www.example.com\u{7}super\u{1F200}califragilisticexpialidocious\u{1B}]8;;\u{7}')}.`, 16, {hard: true});
	assert.equal(result2, 'Check out \u{1B}]8;;https://www.example.com\u{7}my 🈀\u{1B}]8;;\u{7}\n\u{1B}]8;;https://www.example.com\u{7}\u{1B}[42mwebsite\u{1B}[49m\u{1B}]8;;\u{7}, it \u{1B}[41mis\u{1B}[49m\n\u{1B}[41m\u{1B}]8;;https://www.example.com\u{7}super🈀califragi\u{1B}]8;;\u{7}\u{1B}[49m\n\u{1B}[41m\u{1B}]8;;https://www.example.com\u{7}listicexpialidoc\u{1B}]8;;\u{7}\u{1B}[49m\n\u{1B}[41m\u{1B}]8;;https://www.example.com\u{7}ious\u{1B}]8;;\u{7}\u{1B}[49m.');
});

test('wraps ST-terminated hyperlinks correctly', () => {
	// Single word wider than columns, forcing hard wrap through wrapWord.
	const result = wrapAnsi('\u{1B}]8;;https://example.com\u{1B}\\abcdefghij\u{1B}]8;;\u{1B}\\', 5, {hard: true});
	assert.equal(result, '\u{1B}]8;;https://example.com\u{1B}\\abcde\u{1B}]8;;\u{7}\n\u{1B}]8;;https://example.com\u{7}fghij\u{1B}]8;;\u{1B}\\');

	// Soft wrap - 10-char visible text should fit in 20 columns without wrapping
	const result2 = wrapAnsi('\u{1B}]8;;https://example.com\u{1B}\\Click here\u{1B}]8;;\u{1B}\\', 20);
	assert.ok(!result2.includes('\n'));
	assert.ok(result2.includes('\u{1B}]8;;https://example.com\u{1B}\\'));

	// Soft wrap that straddles a line break - hyperlink should be closed/reopened
	const result3 = wrapAnsi('\u{1B}]8;;https://example.com\u{1B}\\hello world\u{1B}]8;;\u{1B}\\', 5);
	const lines = result3.split('\n');
	assert.equal(lines.length, 2);
	assert.equal(stripAnsi(lines[0]), 'hello');
	assert.equal(stripAnsi(lines[1]), 'world');
	// Each line should have the hyperlink open and close tags
	assert.ok(lines[0].includes('\u{1B}]8;;https://example.com'));
	assert.ok(lines[1].includes('\u{1B}]8;;https://example.com'));

	// Mixed BEL and ST terminators in same string
	const result4 = wrapAnsi(
		'\u{1B}]8;;https://a.com\u{7}hello\u{1B}]8;;\u{7} \u{1B}]8;;https://b.com\u{1B}\\world\u{1B}]8;;\u{1B}\\',
		20,
	);
	assert.ok(!result4.includes('\n'));
});

test('does not mix URLs when wrapping multiple BEL-terminated hyperlinks', () => {
	const result = wrapAnsi('\u{1B}]8;;https://a.com\u{7}one\u{1B}]8;;\u{7} \u{1B}]8;;https://b.com\u{7}twothree\u{1B}]8;;\u{7}', 4, {hard: true});
	const lines = result.split('\n');
	assert.deepEqual(lines.map(line => stripAnsi(line)), ['one', 'twot', 'hree']);
	assert.ok(lines[0].includes('https://a.com'));
	assert.ok(!lines[0].includes('https://b.com'));
	assert.ok(lines[1].includes('https://b.com'));
	assert.ok(!lines[1].includes('https://a.com'));
	assert.ok(lines[2].includes('https://b.com'));
	assert.ok(!lines[2].includes('https://a.com'));
});

test('does not mix URLs when wrapping multiple ST-terminated hyperlinks', () => {
	const result = wrapAnsi('\u{1B}]8;;https://a.com\u{1B}\\one\u{1B}]8;;\u{1B}\\ \u{1B}]8;;https://b.com\u{1B}\\twothree\u{1B}]8;;\u{1B}\\', 4, {hard: true});
	const lines = result.split('\n');
	assert.deepEqual(lines.map(line => stripAnsi(line)), ['one', 'twot', 'hree']);
	assert.ok(lines[0].includes('https://a.com'));
	assert.ok(!lines[0].includes('https://b.com'));
	assert.ok(lines[1].includes('https://b.com'));
	assert.ok(!lines[1].includes('https://a.com'));
	assert.ok(lines[2].includes('https://b.com'));
	assert.ok(!lines[2].includes('https://a.com'));
});

test('does not scan ahead to a later BEL hyperlink from an invalid escape', () => {
	const result = wrapAnsi('\u{1B}foo abc \u{1B}]8;;https://ok.com\u{7}ok\u{1B}]8;;\u{7}', 4, {hard: true});
	const lines = result.split('\n');
	const abcLine = lines.find(line => stripAnsi(line).includes('abc'));
	const okLine = lines.find(line => stripAnsi(line).includes('ok'));
	assert.ok(abcLine);
	assert.ok(okLine);
	assert.ok(!abcLine.includes('https://ok.com'));
	assert.ok(okLine.includes('https://ok.com'));
});

test('does not scan ahead to a later ST hyperlink from an invalid escape', () => {
	const result = wrapAnsi('\u{1B}foo abc \u{1B}]8;;https://ok.com\u{1B}\\ok\u{1B}]8;;\u{1B}\\', 4, {hard: true});
	const lines = result.split('\n');
	const abcLine = lines.find(line => stripAnsi(line).includes('abc'));
	const okLine = lines.find(line => stripAnsi(line).includes('ok'));
	assert.ok(abcLine);
	assert.ok(okLine);
	assert.ok(!abcLine.includes('https://ok.com'));
	assert.ok(okLine.includes('https://ok.com'));
});

test('does not scan ahead from an unterminated OSC prelude to a later BEL hyperlink', () => {
	const result = wrapAnsi('\u{1B}]8;;unterminated abc \u{1B}]8;;https://ok.com\u{7}ok\u{1B}]8;;\u{7}', 5, {hard: true});
	const lines = result.split('\n');
	const abcLine = lines.find(line => stripAnsi(line).includes('abc'));
	const okLine = lines.find(line => stripAnsi(line).includes('ok'));
	assert.ok(abcLine);
	assert.ok(okLine);
	assert.ok(!abcLine.includes('https://ok.com'));
	assert.ok(okLine.includes('https://ok.com'));
});

test('does not scan ahead from an unterminated OSC prelude to a later ST hyperlink', () => {
	const result = wrapAnsi('\u{1B}]8;;unterminated abc \u{1B}]8;;https://ok.com\u{1B}\\ok\u{1B}]8;;\u{1B}\\', 5, {hard: true});
	const lines = result.split('\n');
	const abcLine = lines.find(line => stripAnsi(line).includes('abc'));
	const okLine = lines.find(line => stripAnsi(line).includes('ok'));
	assert.ok(abcLine);
	assert.ok(okLine);
	assert.ok(!abcLine.includes('https://ok.com'));
	assert.ok(okLine.includes('https://ok.com'));
});

test('keeps repeated unterminated OSC sequences as text', () => {
	const input = '\u{1B}]x'.repeat(4) + 'abc';
	const result = wrapAnsi(input, 5, {hard: true, trim: false});
	assert.equal(result.replaceAll('\n', ''), input);
	assert.equal(wrapAnsi('\u{1B}]bad\u{1B}Pbad\u{7}ab', 5, {hard: true, trim: false}), '\u{1B}]bad\u{1B}P\nbad\u{7}ab');
});

test('handles repeated unterminated OSC sequences efficiently', {timeout: 3000}, () => {
	const input = '\u{1B}]x'.repeat(80_000) + '\u{1B}[31mabcdefghij\u{1B}[39m';
	const result = wrapAnsi(input, 80, {hard: true, trim: false});
	assert.equal(result.replaceAll('\n', ''), input);
});

test('covers non-SGR/non-hyperlink ansi escapes', () => {
	assert.equal(wrapAnsi('Hello, \u{1B}[1D World!', 8), 'Hello,\u{1B}[1D\nWorld!');
	assert.equal(wrapAnsi('Hello, \u{1B}[1D World!', 8, {trim: false}), 'Hello, \u{1B}[1D \nWorld!');
});

test('wraps parameterized hyperlinks without exposing their control payload', () => {
	const result = wrapAnsi('\u{1B}]8;id=md-test;https://example.com\u{7}abcdefghij\u{1B}]8;;\u{7}', 5, {hard: true});
	assert.equal(result, '\u{1B}]8;id=md-test;https://example.com\u{7}abcde\u{1B}]8;;\u{7}\n\u{1B}]8;id=md-test;https://example.com\u{7}fghij\u{1B}]8;;\u{7}');
});

test('keeps semicolons in the URI of a parameterized hyperlink', () => {
	const result = wrapAnsi('\u{1B}]8;id=1:foo=bar;https://example.com/a;b\u{1B}\\abcdefghij\u{1B}]8;;\u{1B}\\', 5, {hard: true});
	const lines = result.split('\n');
	assert.equal(lines.length, 2);
	assert.equal(stripAnsi(lines[0]), 'abcde');
	assert.equal(stripAnsi(lines[1]), 'fghij');
	assert.ok(lines[1].startsWith('\u{1B}]8;id=1:foo=bar;https://example.com/a;b'));
});

test('keeps generic OSC commands intact', () => {
	for (const terminator of ['\u{7}', '\u{1B}\\']) {
		const input = `\u{1B}]0;window title${terminator}abcdefghij`;
		assert.equal(wrapAnsi(input, 5, {hard: true}), `\u{1B}]0;window title${terminator}abcde\nfghij`);
	}
});

test('treats OSC commands containing controls as plain text', () => {
	for (const control of ['\u{1}', '\u{18}', '\u{1A}', '\u{90}']) {
		const input = `\u{1B}]0;ab${control}cdefghij\u{7}XYZ`;
		const result = wrapAnsi(input, 5, {hard: true, trim: false});
		assert.equal(result.replaceAll('\n', ''), input);
		assert.ok(result.includes('\n'));
		assert.ok(result.indexOf('\n') < result.indexOf('\u{7}'));
	}
});

test('keeps an OSC 8 sequence without a URI field opaque', () => {
	assert.equal(wrapAnsi('\u{1B}]8;x\u{7}abcde', 3, {hard: true, trim: false}), '\u{1B}]8;x\u{7}abc\nde');
});

test('wraps a parameterized hyperlink across more than two rows', () => {
	const result = wrapAnsi('\u{1B}]8;id=x;https://example.com\u{7}abcdefghijklmno\u{1B}]8;;\u{7}', 5, {hard: true});
	const lines = result.split('\n');
	assert.equal(lines.length, 3);
	assert.deepEqual(lines.map(line => stripAnsi(line)), ['abcde', 'fghij', 'klmno']);
	for (const line of lines) {
		assert.ok(line.startsWith('\u{1B}]8;id=x;https://example.com\u{7}'));
		assert.ok(line.endsWith('\u{1B}]8;;\u{7}'));
	}
});

test('keeps the parameters of adjacent hyperlinks separate', () => {
	const result = wrapAnsi('\u{1B}]8;id=a;https://a.com\u{7}one\u{1B}]8;;\u{7} \u{1B}]8;id=b;https://b.com\u{7}twothree\u{1B}]8;;\u{7}', 4, {hard: true});
	assert.deepEqual(result.split('\n'), [
		'\u{1B}]8;id=a;https://a.com\u{7}one\u{1B}]8;;\u{7}',
		'\u{1B}]8;id=b;https://b.com\u{7}twot\u{1B}]8;;\u{7}',
		'\u{1B}]8;id=b;https://b.com\u{7}hree\u{1B}]8;;\u{7}',
	]);
});

test('wraps around non-SGR CSI sequences without swallowing the text', () => {
	// The escape scanner used to run until the next `m`, so a CSI sequence with any other final byte ate the rest of the line.
	assert.equal(wrapAnsi('\u{1B}[2Jabcdefghij', 5, {hard: true}), '\u{1B}[2Jabcde\nfghij');
	assert.equal(wrapAnsi('\u{1B}[1;2Habcdefghij', 5, {hard: true}), '\u{1B}[1;2Habcde\nfghij');
	assert.equal(wrapAnsi('\u{1B}[?25labcdefghij', 5, {hard: true}), '\u{1B}[?25labcde\nfghij');
	assert.equal(wrapAnsi('\u{1B}[>4mabcdefghij', 5, {hard: true}), '\u{1B}[>4mabcde\nfghij');
	assert.equal(wrapAnsi('\u{1B}[Aabcdefghij', 5, {hard: true}), '\u{1B}[Aabcde\nfghij');
});

test('keeps CSI intermediate bytes intact', () => {
	// `ESC [ 1 SP q` sets the cursor shape. Its space is part of the sequence, not a word separator.
	assert.equal(wrapAnsi('\u{1B}[1 qabcdefghij', 5, {hard: true}), '\u{1B}[1 qabcde\nfghij');
});

test('wraps around C1 CSI sequences', () => {
	assert.equal(wrapAnsi('\u{9B}2Jabcdefghij', 5, {hard: true}), '\u{9B}2Jabcde\nfghij');
});

test('a non-SGR CSI sequence at a wrapped line start does not stop style reopening', () => {
	const result = wrapAnsi('\u{1B}[31mab\u{1B}[2Kc', 1, {hard: true, trim: false, wordWrap: false});
	const lines = result.split('\n');
	assert.equal(lines.length, 3);
	assert.ok(lines[2].includes('\u{1B}[2K'));
	assert.ok(lines[2].includes('\u{1B}[31m'));
});

test('treats an unterminated control string as plain text', () => {
	// Without a terminator nothing can be skipped, so the payload is wrapped as the visible text it appears to be.
	assert.equal(wrapAnsi('\u{1B}Punterminated', 5, {hard: true}), '\u{1B}Punte\nrmina\nted');
	assert.equal(wrapAnsi('\u{90}unterminated', 5, {hard: true}), '\u{90}unter\nminat\ned');
	assert.equal(wrapAnsi('\u{9F}unterminated', 5, {hard: true}), '\u{9F}unter\nminat\ned');
	assert.equal(wrapAnsi('\u{1B}]0;ab cde', 5, {hard: true}), '\u{1B}]0;ab\ncde');
});

test('treats unsupported control-string families as plain text', () => {
	for (const introducer of ['\u{1B}P', '\u{1B}X', '\u{1B}^', '\u{1B}_']) {
		const input = `${introducer}payload with spaces\u{1B}\\abcdefghij`;
		assert.equal(wrapAnsi(input, 5, {hard: true, trim: false}), `${introducer}payl\noad \nwith \nspace\ns\u{1B}\\abc\ndefgh\nij`);
	}

	const c1Input = '\u{90}payload with spaces\u{9C}abcdefghij';
	assert.equal(wrapAnsi(c1Input, 5, {hard: true, trim: false}), '\u{90}paylo\nad \nwith \nspace\ns\u{9C}abcd\nefghi\nj');
	assert.equal(wrapAnsi('\u{1B}#8abcdefghij', 5, {hard: true, trim: false}), '\u{1B}#8abc\ndefgh\nij');
	assert.equal(wrapAnsi('\u{1B}[3\n1mabcdefghij', 5, {hard: true, trim: false}), '\u{1B}[3\n1mabc\ndefgh\nij');
});

test('#62, wraps a parameterized hyperlink that also carries SGR styles', () => {
	const result = wrapAnsi('\u{1B}[31m\u{1B}]8;id=x;https://example.com\u{7}abcdefghij\u{1B}]8;;\u{7}\u{1B}[39m', 5, {hard: true});
	assert.equal(result, '\u{1B}[31m\u{1B}]8;id=x;https://example.com\u{7}abcde\u{1B}]8;;\u{7}\u{1B}[39m\n\u{1B}[31m\u{1B}]8;id=x;https://example.com\u{7}fghij\u{1B}]8;;\u{7}\u{1B}[39m');
});

test('#62, wraps a parameterized hyperlink on word boundaries in soft wrap mode', () => {
	const result = wrapAnsi('\u{1B}]8;id=x;https://example.com\u{7}hello world\u{1B}]8;;\u{7}', 5);
	const lines = result.split('\n');
	assert.equal(lines.length, 2);
	assert.equal(stripAnsi(lines[0]), 'hello');
	assert.equal(stripAnsi(lines[1]), 'world');
	for (const line of lines) {
		assert.ok(line.includes('\u{1B}]8;id=x;https://example.com\u{7}'));
	}
});

test('reopens SGR styles across a wrap between fullwidth characters', () => {
	// The row fills at four columns, so the break lands before the third character rather than at the column count.
	assert.equal(wrapAnsi('\u{1B}[31m日本語\u{1B}[39m', 5, {hard: true}), '\u{1B}[31m日本\u{1B}[39m\n\u{1B}[31m語\u{1B}[39m');
});

test('#39, normalizes newlines', () => {
	assert.equal(wrapAnsi('foobar\r\nfoobar\r\nfoobar\nfoobar', 3, {hard: true}), 'foo\nbar\nfoo\nbar\nfoo\nbar\nfoo\nbar');
	assert.equal(wrapAnsi('foo bar\r\nfoo bar\r\nfoo bar\nfoo bar', 3), 'foo\nbar\nfoo\nbar\nfoo\nbar\nfoo\nbar');
});

test('#54, expands tabs before wrapping', () => {
	const result = wrapAnsi('\t\t\t\ttestingtesting', 10, {hard: true, trim: false});
	assert.equal(result, '          \n          \n          \n  testingt\nesting');
});

test('#54, uses tab stops while expanding tabs', () => {
	const result = wrapAnsi('1234\ttest', 10, {hard: true, trim: false});
	assert.equal(result, '1234    \ntest');
});

test('#54, tab expansion ignores ANSI codes when computing column position', () => {
	const result = wrapAnsi(chalk.red('ab') + '\tcd', 20);
	assert.equal(stripAnsi(result), 'ab      cd');
});

test('preserves tab stops across ANSI-split grapheme clusters', () => {
	const input = '👨\u{1B}[31m‍👩‍👧‍👦\tX';
	assert.equal(wrapAnsi(input, 30, {trim: false}), '👨\u{1B}[31m‍👩‍👧‍👦      X');
});

test('closes and reopens styles around a carriage return before a wrap', () => {
	const result = wrapAnsi('\u{1B}[31mfoo\r bar\u{1B}[39m', 3);
	assert.equal(result, '\u{1B}[31mfoo\r\u{1B}[39m\n\u{1B}[31mbar\u{1B}[39m');
});

test('keeps a row of zero-width words linear rather than quadratic', {timeout: 3000}, () => {
	const zeroWidthWords = 'a' + ' \u{1B}[31m'.repeat(80_000);
	assert.equal(stripAnsi(wrapAnsi(zeroWidthWords, 80)), 'a');
	assert.equal(wrapAnsi(zeroWidthWords, 80, {wordWrap: false}), zeroWidthWords.replaceAll(' ', ''));

	const unterminatedCsi = `\u{1B}[${'1'.repeat(80_000)}${' '.repeat(80_000)}`;
	assert.ok(wrapAnsi(unterminatedCsi, 80).startsWith(`\u{1B}[${'1'.repeat(80_000)}`));
});

test('places the word after a hard-wrapped word at the right column', () => {
	// The row that the long word ends on decides where the next word goes.
	assert.equal(wrapAnsi('aaabb c', 3, {hard: true}), 'aaa\nbb\nc');
	assert.equal(wrapAnsi('aaab c', 3, {hard: true}), 'aaa\nb c');
	assert.equal(wrapAnsi('aaaaaa b', 3, {hard: true}), 'aaa\naaa\nb');
});

test('does not reopen styles on a trailing empty row', () => {
	assert.equal(wrapAnsi('\u{1B}[31mabc\n', 3), '\u{1B}[31mabc\u{1B}[39m\n');
	assert.equal(wrapAnsi('\u{1B}]8;;https://example.com\u{7}abc\n', 3), '\u{1B}]8;;https://example.com\u{7}abc\u{1B}]8;;\u{7}\n');
});

test('keeps a sequence whole when a combining mark follows it', () => {
	// The text is normalized, but a sequence must not be: a combining mark after it composes with the last character of the sequence and destroys it
	const input = '\u{1B}[31ḿxyzw';
	const result = wrapAnsi(input, 3, {hard: true});

	assert.equal(result, '\u{1B}[31ḿxyz\u{1B}[39m\n\u{1B}[31mw');
	assert.equal(stripAnsi(result).split('\n').every(line => stringWidth(line) <= 3), true);
});

test('keeps a C1 SGR sequence whole when a combining mark follows it', () => {
	assert.equal(wrapAnsi('\u{9B}31ḿxyzw', 3, {hard: true}), '\u{9B}31ḿxyz\u{1B}[39m\n\u{1B}[31mw');
});

test('keeps a non-SGR CSI sequence whole when a combining mark follows it', () => {
	// NFC would otherwise compose the final `n` with the acute accent into `ń`.
	assert.equal(wrapAnsi('\u{1B}[6ńxyzw', 3, {hard: true}), '\u{1B}[6ńxyz\nw');
});

test('continues to normalize plain text around sequences', () => {
	assert.equal(wrapAnsi('Å\u{1B}[31mÉ\u{1B}[39mÇ', 10), 'Å\u{1B}[31mÉ\u{1B}[39mÇ');
});

test('does not normalize text inside OSC sequences', () => {
	const input = '\u{1B}]0;Å\u{7}text';
	assert.equal(wrapAnsi(input, 10), input);
});

test('keeps a grapheme cluster together when a sequence falls inside it', () => {
	for (const options of [{hard: true}, {wordWrap: false}]) {
		assert.equal(wrapAnsi('a\u{1B}[0m\u{301}b', 1, options), 'a\u{1B}[0m\u{301}\nb');
		assert.equal(wrapAnsi('👩\u{1B}[31m\u{200D}💻x\u{1B}[39m', 2, options), '👩\u{1B}[31m\u{200D}💻\u{1B}[39m\n\u{1B}[31mx\u{1B}[39m');
		// Multiple sequences inside one cluster, including a hyperlink
		assert.equal(wrapAnsi('xa\u{1B}[1m\u{1B}]8;;https://example.com\u{7}\u{301}\u{1B}]8;;\u{7}\u{1B}[22m\u{323}b', 2, options), 'xa\u{1B}[1m\u{1B}]8;;https://example.com\u{7}\u{301}\u{1B}]8;;\u{7}\u{1B}[22m\u{323}\nb');
	}
});

test('keeps styles across newlines in the input', () => {
	assert.equal(wrapAnsi('\u{1B}[31mfoo bar\nbaz\u{1B}[39m', 10), '\u{1B}[31mfoo bar\u{1B}[39m\n\u{1B}[31mbaz\u{1B}[39m');

	// The bold of the first line must survive a wrap in the second line, as bold and dim share a close code
	assert.equal(wrapAnsi('\u{1B}[1mone\n\u{1B}[2mtwo six\u{1B}[0m', 3), '\u{1B}[1mone\u{1B}[22m\n\u{1B}[1m\u{1B}[2mtwo\u{1B}[22m\u{1B}[22m\n\u{1B}[1m\u{1B}[2msix\u{1B}[0m');

	// An empty row in between does not lose the style
	assert.equal(wrapAnsi('\u{1B}[31mfoo\n\nbar\u{1B}[39m', 3), '\u{1B}[31mfoo\u{1B}[39m\n\n\u{1B}[31mbar\u{1B}[39m');

	assert.equal(wrapAnsi('\u{1B}]8;;https://example.com\u{7}foo\nbar\u{1B}]8;;\u{7}', 3), '\u{1B}]8;;https://example.com\u{7}foo\u{1B}]8;;\u{7}\n\u{1B}]8;;https://example.com\u{7}bar\u{1B}]8;;\u{7}');
});

test('does not add spaces past the column limit before a zero-width space', () => {
	assert.equal(wrapAnsi('abc \u{200B} def', 3, {wordWrap: false}), 'abc\u{200B}\ndef');
	assert.equal(wrapAnsi('abc\t\u{200B}\tdef', 3, {wordWrap: false}), 'abc\u{200B}\ndef');
});

test('does not add an empty row for trailing spaces when word wrapping is disabled', () => {
	assert.equal(wrapAnsi('abc ', 3, {wordWrap: false}), 'abc');
	assert.equal(wrapAnsi('abc   \ndef', 3, {wordWrap: false}), 'abc\ndef');
	assert.equal(wrapAnsi('abc   def', 3, {wordWrap: false}), 'abc\ndef');
	assert.equal(wrapAnsi('abc ', 3, {wordWrap: false, trim: false}), 'abc\n ');
});

test('keeps whitespace other than spaces', () => {
	assert.equal(wrapAnsi('foo\n \u{A0} \n\u{3000}\nbar', 80), 'foo\n\u{A0}\n\u{3000}\nbar');
	assert.equal(wrapAnsi('\u{A0}\u{A0}foo bar', 80), '\u{A0}\u{A0}foo bar');
	assert.equal(wrapAnsi('\u{3000}吾輩は 猫である', 80), '\u{3000}吾輩は 猫である');
	assert.equal(wrapAnsi('foo \u{A0}bar baz', 4), 'foo\n\u{A0}bar\nbaz');
});

test('treats character set sequences as zero width and never splits them', () => {
	// `tput sgr0` outputs `ESC ( B` before the reset
	assert.equal(wrapAnsi('\u{1B}[1mbold\u{1B}(B\u{1B}[m text', 9), '\u{1B}[1mbold\u{1B}(B\u{1B}[m text');
	assert.equal(wrapAnsi('\u{1B}[1mab\u{1B}(B\u{1B}[m', 3, {hard: true}), '\u{1B}[1mab\u{1B}(B\u{1B}[m');
	assert.equal(wrapAnsi('\u{1B})0abcd', 2, {hard: true}), '\u{1B})0ab\ncd');
});
