import { Body, Controller, Delete, Get, HttpCode, Module, Param, Patch, Post, Req } from "@nestjs/common";
import { ApiBearerAuth, ApiBody, ApiOperation, ApiTags } from "@nestjs/swagger";
import type { AuthenticatedPrincipal } from "../auth/auth.guard.js";
import { Public } from "../auth/public.decorator.js";
import { requirePlatformAdmin } from "../auth/staff-access.js";
import { UuidParamPipe } from "../common/uuid.pipe.js";
import { ReviewsService } from "./reviews.service.js";

type AuthenticatedRequest = { user: AuthenticatedPrincipal };

@ApiTags("Reviews")
@Controller()
export class ReviewsController {
  constructor(private readonly reviews: ReviewsService) {}

  @Post("reviews")
  @ApiBearerAuth()
  @ApiOperation({ summary: "Review a completed visit; shown after VitalsGo checks it" })
  @ApiBody({
    schema: {
      type: "object",
      required: ["appointmentId", "rating"],
      properties: { appointmentId: { type: "string", format: "uuid" }, rating: { type: "integer", minimum: 1, maximum: 5 }, comment: { type: "string", maxLength: 1000 } },
    },
  })
  create(@Req() request: AuthenticatedRequest, @Body() body: unknown) {
    return this.reviews.create(request.user.id, body);
  }

  @Get("reviews/me")
  @ApiBearerAuth()
  @ApiOperation({ summary: "List your own reviews" })
  mine(@Req() request: AuthenticatedRequest) {
    return this.reviews.mine(request.user.id);
  }

  @Delete("reviews/:reviewId")
  @HttpCode(204)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Delete your own review" })
  remove(@Req() request: AuthenticatedRequest, @Param("reviewId", UuidParamPipe) id: string) {
    return this.reviews.remove(request.user.id, id);
  }

  @Public()
  @Get("hospitals/:hospitalId/reviews")
  @ApiOperation({ summary: "Read checked reviews of a hospital, without names" })
  forHospital(@Param("hospitalId", UuidParamPipe) id: string) {
    return this.reviews.forHospital(id);
  }

  @Get("admin/reviews")
  @ApiBearerAuth()
  @ApiOperation({ summary: "List reviews waiting to be checked" })
  waiting(@Req() request: AuthenticatedRequest) {
    requirePlatformAdmin(request.user);
    return this.reviews.waiting();
  }

  @Patch("admin/reviews/:reviewId")
  @ApiBearerAuth()
  @ApiOperation({ summary: "Publish or reject a review" })
  @ApiBody({ schema: { type: "object", required: ["status"], properties: { status: { type: "string", enum: ["PUBLISHED", "REJECTED"] } } } })
  decide(@Req() request: AuthenticatedRequest, @Param("reviewId", UuidParamPipe) id: string, @Body() body: unknown) {
    requirePlatformAdmin(request.user);
    return this.reviews.decide(request.user.id, id, body);
  }
}

@Module({ controllers: [ReviewsController], providers: [ReviewsService] })
export class ReviewsModule {}
