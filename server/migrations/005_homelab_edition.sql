-- The homelab edition: three projects, and prompts for an AI agent where the code used to be.
-- Only the lines that are still as they were sent out first are changed. Anything edited in the admin panel stays.

update email_templates set body = replace(replace(replace(replace(body,
  'The code for all six projects comes as a separate zip: [download the code]({code_link}).',
  'The prompts for all three projects come as a separate zip: [download the prompts]({code_link}). Paste one into Claude, ChatGPT or any other AI agent and it writes the program for you.'),
  '1. Choose the size of your lab on page 6. One of them fits in a box.',
  '1. Choose the level of your lab on pages 5 to 7. The first one fits on a small desk.'),
  '2. Check the shopping list on page 12 before you spend anything.',
  '2. Check the shopping list on page 25 before you spend anything.'),
  '3. Build the blinking light on page 37. It''s small, and it teaches you most of what comes later.',
  '3. Build the night light on page 40. It takes one evening, and it teaches you most of what comes later.')
where key = 'playbook';
