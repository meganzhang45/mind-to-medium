# MindToMedium
## Share your work-in-progress and have other people comment, give suggestions, and keep you motivated!

MindToMedium is a web application that helps you keep track your art projects, brainstorm, and bounce off other people's ideas to fuel your own!

This application is useful for anyone with a creative mind, but struggles to expand on their idea and finds themself stuck on what direction to take it in. It is useful for fueling creativity and encourage individuals to create authentic artwork and steer away from relying on AI.

## User Interview

I interviewed my friend about this idea, who suggested that my platform to focus more on user-user interaction rather than as a personal web application where you can keep track of your art projects yourself. This user-user interaction will serve as a stronger accountability system and encourage users to expand on their creative ideas. 

## User Stories

### Story 1: Look at other artworks in progress

#### Statement

> As an artist, I want to view a feed of other peoeple's works in progress, so that I can find inspiration for my projects.

#### Success Criteria

* Given three posts exist, when I open the feed, then I see all three, each showing its title, medium, photo, description, cheers, and an alias username associated with the post.

#### Error Criteria

* None.

### Story 2: Upload a new post 

#### Statement

> As an artist, I want to share my works in progress so I that can recieve feedback and motivation from other users.

#### Success Criteria

* Given I provide a title, an anonymized username of choice, a medium from the allowed list, a photo link, and a description, when I create a post, then it appears in the feed.
* When no username and/or description is provided, when I create a post, it will display the default username "Anonymous" and/or a blank description. 

#### Error Criteria

* Given a post with an empty title, when I try to create it, then the operation reports an error and no post is added.
* Given a medium that is not in the allowed list, when I try to create a post, then the operation reports an error.
* Given a post with no photo, when I try to create it, then the operation reports an error and no post is added.

### Story 3: Filter for a specific medium

#### Statement

> As an artist, I want to filter my feed by medium, so I can recieve feedback and get inspiration tailored to the project I am interested in or working on. 

#### Success Criteria

* When I want to find inspiration or discussions for art projects of a specific medium, then I am able to filter all the posts and request a medium through a pre-determined list of mediums.

* Given two painting posts and one drawing post, when I filter by "painting", then I get exactly the two painting posts.
* Given no posts in "sculpture", when I filter by "sculpture", then I get an empty result.
* Given a filter is applied, when I clear it, then I see all posts again.
* Given a new post in the medium I am filtering by, when I filter again, then the new post is included.

#### Error Criteria

* Given a medium that is not in the pre-determined list, when I filter by it, then the operation reports an error outcome.

### Story 4: Comment on other people's works in progress

#### Statement

> As an artist, I want to leave comments on other people's posts so that I can provide suggestions and others accountable to finish their art projects.

#### Success Criteria

* Given an existing post, when I add a comment, then the comment appears on that post.
* Given a post with two comments, then both comments are shown, newest to oldest, along with the alias of the user who created it.

#### Error Criteria

* Given an empty comment, when I try to submit it, then the operation reports an error outcome and no comment is added.


### Story 5: Save the feed

#### Statement

> As an artist, I want my posts and comments to be saved automatically, so that my work-in-progress and the feedback I received are not lost when the server stops.

#### Success Criteria

* Given I create a post, when the post is added to the feed, then the full feed (all posts, with their comments and number of cheers) is written to the save file.
* Given I add a comment to a post, when the comment is added, then the updated feed is written to the save file.
* Given a post or comment that is rejected with an error, when the operation fails, then the save file is left unchanged.

#### Error Criteria

* Given the save file breaks the pre-conditions for a post, when a post is created, then the operation reports an error and the previous save file is not corrupted.
* Given a feed that violates the collection rules (for example, a post with an empty title or a medium not in the allowed list), when I try to save it, then the operation reports an error and nothing is written.

### Story 6: Load and restore the feed

#### Statement

> As an artist, I want the feed to be restored when the server starts, so that I can see the posts and comments that were there before and continue where I left off.

#### Success Criteria

* Given a save file with three posts, when the server starts, then the feed contains those three posts, newest first, each with its title, alias username, medium, photo, description, cheers, and comments.
* Given a post with two comments in the save file, when the feed is restored, then both comments appear on that post in the same order as before.
* Given no save file exists (a first run), when the server starts, then the feed starts empty and no error is shown to the user.
* Given a feed that was restored, when I filter by a medium, then the filter works on the restored posts as it does on new ones.

#### Error Criteria

* Given a save file that exists but cannot be read or parsed (for example, it is not valid JSON), when the server starts, then the operation reports an error and the feed is not replaced with partial data.
* Given a save file containing a post that breaks the collection rules (an empty title, a medium not in the allowed list, a missing photo, or an empty comment), when the server starts, then that post is skipped, every valid post is still loaded, and no error is shown to the user.


### Story 7: Cheer on someone's work

#### Statement

> As an artist, I want to cheer on other people's works in progress with one click, so that I can give quick encouragement without having to write a comment.

#### Success Criteria

* Given an existing post with no cheers, when I cheer it, then the post shows one cheer.
* Given a post with two cheers, when I cheer it, then the post shows three cheers.
* Given two posts with different numbers of cheers, when I view the feed, then each post shows its own cheer count.
* Given a post that has been cheered, when the server restarts, then the post still shows the same number of cheers.

#### Error Criteria

* Given a post that does not exist, when I try to cheer it, then the operation reports an error and no cheer is recorded.

### Story 8: Show a feed of the top 50 most cheered posts on the website

#### Statement

> As an artist, I want to be able to see a collection of top cheered posts on the website, so that I can get inspiration from popular posts and encourage them to finish their projects. 

#### Success Criteria

* Given a post with 100 cheers, if it has the highest number of cheers on the website, it will appear at the top of the feed.
* Given a feed of featured posts, the top 50 most cheered posts will be shown in descending order based on the number of cheers.
* Given two or more posts with an equal number of cheers, then the post posted first will be shown above the one posted after
* Given that a different post recieves more cheers than the 50th post on the top cheered feed, then the 50th post will be removed from the feed and the new post will be added to it.

#### Error Criteria

* Given a post that does not exist, it will not appear on the feed of featured posts.

## Final Design

### Overview

The system has a browser UI, a thin HTTP layer, and a core that owns the rules and the saved data. Dependencies point inward: the core (`Post` and `Feed`) imports nothing except the `Result` type, so it knows nothing about HTTP, the filesystem, or the browser.

```
Browser                                    Server
-------                                    ------
browser.ts (bundled to public/app.js)      start.ts
  -> page.ts, postForm.ts, PostCard          -> routes.ts -> handlers.ts
       -> ApiClient --HTTP------------------>     -> AppService (service.ts)
       -> view/posts.ts, ui/dom.ts                      -> Feed, Post (model/forum.ts)
                                                        -> readJsonFile / writeJsonFile (persistence.ts)
```

### Main classes and methods

**Core (`src/server/model/forum.ts`)**
- **`Post`** is one piece of work in progress. Its constructor enforces the invariant (non-empty title and photo, allowed medium, empty username becomes "Anonymous") and throws otherwise. Its methods are `addComment` (newest first, rejects blank text), `cheer`, `toData`, the getters, and `getId`/`assignId`. Its fields are private, and `getComments` and `toData` return copies, so outside code cannot break the invariant.
- **`Feed`** is the ordered collection of posts, newest first. Its methods are `updateFeed` (adds a post and gives it the next id), `getPost`, `viewFeed`, `filterFeed` (returns an error for an unknown medium), `topPosts` (up to 50 posts, most cheered first, ties by older post), `toData`, and the static `Feed.load`. `Feed.load` rebuilds a feed from untrusted parsed JSON and rebuilds each post through the `Post` constructor, so saved posts and new posts obey the same rules.
- `PostData` and `FeedData` are the plain-data shapes of the save file. They are the only link between the core and the file.

**Server**
- **`persistence.ts`** has `readJsonFile` and `writeJsonFile`. They read and write JSON at a path and know nothing about posts. A missing file is `ok(undefined)`, and a file that is unreadable or not JSON is an error.
- **`AppService`** (`service.ts`) holds the one live `Feed` and the save path. `load()` reads the file and builds the feed with `Feed.load`, `save()` writes `feed.toData()`, and `getFeed()` gives handlers the feed. `startService` builds it at startup and throws if the save file exists but is invalid. `findPost` looks a post up by id string.
- **`handlers.ts` and `routes.ts`** turn HTTP requests into calls on the service and feed, and results into status codes and JSON. `routes.ts` maps URLs to handlers.

**Browser**
- **`ApiClient`** (`client/api.ts`) is the only code that calls the server. Each method returns a `Result` instead of throwing.
- **`PostCard`** (`ui/`) renders one post (photo, details, cheer button, comments) and updates only itself using the post the server returns. **`postForm.ts`** handles the share form, and **`page.ts`** loads the feed and creates one `PostCard` per post.
- **`view/posts.ts`** has pure functions that turn data into display text (`byline`, `cheerText`, `commentsHeading`, `mediumLabel`). **`ui/dom.ts`** has the DOM helpers.

### Strengths

1. **The rules live in a core with no input or output, so every user story can be tested in memory.** `Post` and `Feed` depend only on `Result`, so `forum.test.ts` can check each success and error criterion without a server or files, while `persistence.test.ts` and `handlers.test.ts` each cover one layer. A change to a rule (for example the 50-post limit in `topPosts`) touches only `Feed`.
2. **Persistence is generic, so a second collection type would be cheap to save.** `readJsonFile` and `writeJsonFile` know nothing about posts. A new collection (user profiles, say) would need its own `toData` and `load` pair next to its class and a second path in a service, but the file code would not change.
3. **Invalid data can't enter the core by any route.** New posts, comments, and saved posts all go through the `Post` constructor and `addComment`, so there is one place where the invariant is defined. `startService` also refuses to start on a bad save file, so the server can't start empty and overwrite a file the user could still repair.

### Weaknesses and how to improve them

1. **The list of mediums is spread across many places, so adding one is a multi-file change.** "painting, drawing, sculpture" appears in the `Medium` type, in `isMedium`, and in three error-message strings in `forum.ts`. It also appears in `mediumLabel` in `view/posts.ts` and in both `<select>` elements in `public/index.html`. Adding "photography" means editing all of these, and missing one gives a form that offers a medium the server rejects or a filter that matches nothing. *Improvement:* define `const MEDIUMS = ["painting", "drawing", "sculpture"] as const` once in a shared module and derive `Medium` and `isMedium` from it. Build the error messages with `MEDIUMS.join(", ")`, and have the browser fill both selects from the same list instead of hard-coding the HTML.
2. **Saving after a change depends on each handler remembering to do it.** `AppService` exposes the live feed through `getFeed()` and a separate `save()`, so every handler mutates the feed and then calls `save()` itself. A new operation such as deleting a post could forget the save, or save before checking the result. If a write fails, memory is already ahead of the file. Each save also rewrites the whole feed, so the cost of one cheer grows with the number of posts. *Improvement:* move the operations into `AppService` (`createPost`, `addComment`, `cheer`), each of which changes the feed, saves, and returns a `Result`. Handlers then never touch `save()`, and a different storage method (a database) would change only the service.
3. **Post ids are not saved, so they depend on the order of the save file.** `PostData` has no `id`, and `Feed.load` renumbers posts from 1, oldest first. That works only because posts are never deleted. If deleting is added, ids would shift after a restart, so an id held by a browser, or in a future per-user list of cheered posts, could point at a different post. Also, `assignId` is public, and "only `Feed.updateFeed` may call it" is enforced by a comment alone. *Improvement:* save `id` in `PostData`, set `nextId` to the largest saved id plus one on load, and let `Feed` assign ids when it creates a post, so `assignId` can be removed.
4. **`PostCard` does too much, so adding a feature to a post means editing one long constructor.** It builds the photo, details, cheer row, comments, and comment form, and also holds the cheer and comment logic. The once-per-session cheer limit is a good example: it lives inside `PostCard.cheer`, and the next feature (reporting a comment, deleting a post) would add more fields and handlers to the same class. *Improvement:* split it into `CheerButton` and `CommentSection` classes that each take the post and the `ApiClient`, leaving `PostCard` to assemble them, so each can change independently.

## Demo Video

https://youtu.be/8v_S1HQPRWs